'use strict';

const NotFoundError = require('../../errors/NotFoundError');
const AuthorizationError = require('../../errors/AuthorizationError');
const DefaultNotificationRepository = require('../repositories/NotificationRepository');
const { DEFAULT_PREFS } = require('../repositories/NotificationRepository');
const { EmailProvider } = require('../providers/EmailProvider');

class NotificationService {
  constructor({
    repo = DefaultNotificationRepository,
    emailProvider = new EmailProvider(),
  } = {}) {
    this.repo = repo;
    this.emailProvider = emailProvider;
  }

  async listForUser(userId, filters) {
    return this.repo.findForUser(userId, filters);
  }

  async getUnreadCount(userId) {
    return this.repo.countUnread(userId);
  }

  async markAsRead(id, userId) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundError('Notification not found.');
    if (existing.userId !== userId) {
      throw new AuthorizationError('You are not authorized to modify another user\'s notification.');
    }
    if (existing.isRead) return existing;
    return this.repo.markRead(id, userId);
  }

  async markAllAsRead(userId) {
    const updatedCount = await this.repo.markAllRead(userId);
    return { updatedCount };
  }

  async deleteNotification(id, userId) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundError('Notification not found.');
    if (existing.userId !== userId) {
      throw new AuthorizationError('You are not authorized to delete another user\'s notification.');
    }
    await this.repo.deleteForUser(id, userId);
    return { deleted: true, id };
  }

  async getPreferences(userId) {
    const prefs = await this.repo.getPreferences(userId);
    return {
      ...prefs,
      emailService: this.emailProvider.getStatus(),
    };
  }

  async updatePreferences(userId, updates) {
    // Critical safety alerts cannot be silenced in-app
    const sanitized = {
      ...updates,
      aiCriticalAlerts: true,
    };
    const saved = await this.repo.upsertPreferences(userId, sanitized);
    return {
      ...saved,
      emailService: this.emailProvider.getStatus(),
    };
  }

  async _dispatch(recipients = [], buildRecord, { prefKey = 'complaintUpdates', critical = false } = {}) {
    const uniqueIds = Array.from(new Set(recipients.filter(Boolean)));
    if (uniqueIds.length === 0) return [];

    const prefsMap = await this.repo.getPreferencesMap(uniqueIds);
    const toInsert = [];
    const emailTargets = [];

    for (const userId of uniqueIds) {
      const prefs = prefsMap.get(userId) || DEFAULT_PREFS;
      if (!critical && (!prefs.inAppEnabled || prefs[prefKey] === false)) {
        continue;
      }

      const rec = buildRecord(userId);
      if (rec.dedupeKey) {
        const dup = await this.repo.existsByDedupeKey(userId, rec.dedupeKey);
        if (dup) continue;
      }

      toInsert.push({
        userId,
        type: rec.type || 'complaint',
        eventKey: rec.eventKey || null,
        title: rec.title,
        message: rec.message,
        referenceId: rec.complaintId || rec.referenceId || null,
        complaintId: rec.complaintId || null,
        metadata: rec.metadata || null,
        dedupeKey: rec.dedupeKey || null,
      });

      if (prefs.emailEnabled && this.emailProvider.isConfigured()) {
        emailTargets.push({ userId, title: rec.title, message: rec.message });
      }
    }

    const created = toInsert.length > 0 ? await this.repo.createMany(toInsert) : [];

    if (emailTargets.length > 0) {
      try {
        const emailMap = await this.repo.findUserEmails(emailTargets.map((t) => t.userId));
        for (const t of emailTargets) {
          const email = emailMap.get(t.userId);
          if (email) {
            void this.emailProvider.sendEmail({
              to: email,
              subject: `[Nashik One] ${t.title}`,
              text: t.message,
            });
          }
        }
      } catch {
        // Email failures must never break in-app notifications
      }
    }

    return created;
  }

  async notifyComplaintSubmitted(complaint) {
    try {
      if (!complaint) return;
      if (complaint.submittedById) {
        await this._dispatch(
          [complaint.submittedById],
          () => ({
            type: 'complaint',
            eventKey: 'complaint_submitted',
            title: 'Complaint Submitted',
            message: `Your complaint "${complaint.title}" has been registered for municipal review.`,
            complaintId: complaint.id,
            dedupeKey: `complaint_submitted:${complaint.id}`,
            metadata: { status: complaint.status },
          }),
          { prefKey: 'complaintUpdates' }
        );
      }

      if (complaint.departmentId) {
        const staffIds = await this.repo.findDepartmentStaffUserIds(complaint.departmentId);
        await this._dispatch(
          staffIds,
          () => ({
            type: 'complaint',
            eventKey: 'department_new_complaint',
            title: 'New Department Complaint',
            message: `New complaint "${complaint.title}" (${complaint.severity || 'medium'}) received in your department.`,
            complaintId: complaint.id,
            dedupeKey: `dept_new:${complaint.id}:${complaint.departmentId}`,
            metadata: { departmentId: complaint.departmentId, severity: complaint.severity },
          }),
          { prefKey: 'assignmentAlerts' }
        );
      }
    } catch (err) {
      console.warn(`[NotificationService] notifyComplaintSubmitted error: ${err.message}`);
    }
  }

  async notifyComplaintAssigned({ complaint, departmentId, assignedToId, previousDepartmentId }) {
    try {
      if (!complaint) return;
      const isReassign = Boolean(previousDepartmentId || complaint.assignedToId);
      const eventKey = isReassign ? 'complaint_reassigned' : 'complaint_assigned';

      if (complaint.submittedById) {
        await this._dispatch(
          [complaint.submittedById],
          () => ({
            type: 'complaint',
            eventKey: 'complaint_assigned',
            title: 'Complaint Assigned to Department',
            message: `Your complaint "${complaint.title}" has been assigned for action.`,
            complaintId: complaint.id,
            metadata: { departmentId },
          }),
          { prefKey: 'complaintUpdates' }
        );
      }

      if (assignedToId) {
        await this._dispatch(
          [assignedToId],
          () => ({
            type: 'complaint',
            eventKey,
            title: isReassign ? 'Complaint Reassigned to You' : 'New Complaint Assigned to You',
            message: `Complaint "${complaint.title}" has been assigned to you.`,
            complaintId: complaint.id,
            metadata: { departmentId, assignedToId },
          }),
          { prefKey: 'assignmentAlerts' }
        );
      }

      if (departmentId) {
        const adminIds = await this.repo.findDepartmentStaffUserIds(departmentId, { adminsOnly: true });
        await this._dispatch(
          adminIds.filter((id) => id !== assignedToId),
          () => ({
            type: 'complaint',
            eventKey: 'department_assignment',
            title: 'Department Complaint Assignment',
            message: `Complaint "${complaint.title}" was assigned within your department.`,
            complaintId: complaint.id,
            metadata: { departmentId, assignedToId },
          }),
          { prefKey: 'assignmentAlerts' }
        );
      }
    } catch (err) {
      console.warn(`[NotificationService] notifyComplaintAssigned error: ${err.message}`);
    }
  }

  async notifyComplaintStatusChanged({ complaint, previousStatus, newStatus, updatedById }) {
    try {
      if (!complaint) return;
      let eventKey = 'complaint_status_changed';
      let title = 'Complaint Status Updated';
      if (newStatus === 'resolved') {
        eventKey = 'complaint_resolved';
        title = 'Complaint Marked Resolved';
      } else if (previousStatus === 'resolved' && newStatus === 'in_progress') {
        eventKey = 'complaint_reopened';
        title = 'Complaint Reopened';
      }

      if (complaint.submittedById && complaint.submittedById !== updatedById) {
        await this._dispatch(
          [complaint.submittedById],
          () => ({
            type: 'complaint',
            eventKey,
            title,
            message: `Complaint "${complaint.title}" moved from ${previousStatus.replace('_', ' ')} to ${newStatus.replace('_', ' ')}.`,
            complaintId: complaint.id,
            metadata: { previousStatus, newStatus },
          }),
          { prefKey: 'complaintUpdates' }
        );
      }

      if (complaint.assignedToId && complaint.assignedToId !== updatedById) {
        await this._dispatch(
          [complaint.assignedToId],
          () => ({
            type: 'complaint',
            eventKey,
            title,
            message: `Assigned complaint "${complaint.title}" is now ${newStatus.replace('_', ' ')}.`,
            complaintId: complaint.id,
            metadata: { previousStatus, newStatus },
          }),
          { prefKey: 'assignmentAlerts' }
        );
      }
    } catch (err) {
      console.warn(`[NotificationService] notifyComplaintStatusChanged error: ${err.message}`);
    }
  }

  async notifyAISeverity({ complaint, analysis }) {
    try {
      if (!complaint || !analysis) return;
      const sev = String(analysis.severity || '');
      if (sev !== 'Critical' && sev !== 'High') return;

      const targetDeptId = complaint.departmentId || analysis.recommendedDepartmentId;
      const staffIds = targetDeptId
        ? await this.repo.findDepartmentStaffUserIds(targetDeptId)
        : [];
      const superAdminIds = sev === 'Critical' ? await this.repo.findSuperAdminUserIds() : [];
      const recipients = Array.from(new Set([...staffIds, ...superAdminIds]));

      const eventKey = sev === 'Critical' ? 'ai_critical_alert' : 'ai_high_alert';
      const title =
        sev === 'Critical'
          ? 'URGENT AI Alert: Critical-Severity Complaint'
          : 'AI Alert: High-Severity Complaint';
      const message =
        sev === 'Critical'
          ? `Advisory AI flagged "${complaint.title}" (${analysis.category}) as Critical severity requiring immediate human review.`
          : `Advisory AI flagged "${complaint.title}" (${analysis.category}) as High severity.`;

      await this._dispatch(
        recipients,
        () => ({
          type: 'system',
          eventKey,
          title,
          message,
          complaintId: complaint.id,
          dedupeKey: `ai_sev:${complaint.id}:${sev}`,
          metadata: { severity: sev, category: analysis.category, isAdvisory: true },
        }),
        { prefKey: 'aiCriticalAlerts', critical: sev === 'Critical' }
      );
    } catch (err) {
      console.warn(`[NotificationService] notifyAISeverity error: ${err.message}`);
    }
  }

  async notifyAIFallbackAlert({ complaint, reason }) {
    try {
      const superAdminIds = await this.repo.findSuperAdminUserIds();
      const hourBucket = new Date().toISOString().slice(0, 13);
      await this._dispatch(
        superAdminIds,
        () => ({
          type: 'system',
          eventKey: 'ai_fallback_alert',
          title: 'AI Service Fallback Activated',
          message: `Gemini AI fell back to deterministic triage (${reason || 'unavailable'}) on complaint "${complaint?.title || 'Unknown'}".`,
          complaintId: complaint?.id || null,
          dedupeKey: `ai_fallback:${hourBucket}`,
          metadata: { reason },
        }),
        { prefKey: 'aiCriticalAlerts', critical: false }
      );
    } catch (err) {
      console.warn(`[NotificationService] notifyAIFallbackAlert error: ${err.message}`);
    }
  }
}

module.exports = new NotificationService();
module.exports.NotificationService = NotificationService;

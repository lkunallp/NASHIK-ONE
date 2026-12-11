'use strict';

const { ROLES } = require('../../constants/roles');
const NotFoundError = require('../../errors/NotFoundError');
const AuthorizationError = require('../../errors/AuthorizationError');
const { GeminiProvider } = require('../providers/GeminiProvider');
const { buildClassificationPrompt } = require('../prompts/complaint-classification');
const ComplaintAIValidator = require('../validators/ComplaintAIValidator');
const DefaultAIRepository = require('../repositories/ComplaintAIRepository');
const DefaultComplaintRepository = require('../../complaints/repositories/ComplaintRepository');
const DefaultDepartmentRepository = require('../../departments/repositories/DepartmentRepository');
const DefaultNotificationService = require('../../notifications/services/NotificationService');

const KEYWORD_RULES = [
  { regex: /\b(fire|burn|smoke|flame|spark|explosion)\b/i, category: 'Fire', severity: 'Critical', deptHints: ['fire', 'emergency', 'safety'] },
  { regex: /\b(gas leak|lpg|methane|gas smell|cylinder)\b/i, category: 'Gas', severity: 'Critical', deptHints: ['gas', 'fire', 'emergency'] },
  { regex: /\b(flood|waterlogging|submerged|overflow|inundat)\b/i, category: 'Flood', severity: 'High', deptHints: ['drainage', 'storm', 'flood', 'water'] },
  { regex: /\b(water|pipe|leak|drinking|tap|supply|contamination)\b/i, category: 'Water', severity: 'Medium', deptHints: ['water'] },
  { regex: /\b(electrocution|live wire|short circuit|transformer|power|electric|streetlight|outage)\b/i, category: 'Electricity', severity: 'High', deptHints: ['electric', 'power', 'light'] },
  { regex: /\b(traffic|signal|congestion|accident|junction|jam)\b/i, category: 'Traffic', severity: 'Medium', deptHints: ['traffic', 'road', 'transport'] },
  { regex: /\b(garbage|waste|trash|sanitation|sewage|drain|toilet|clean)\b/i, category: 'Sanitation', severity: 'Medium', deptHints: ['sanitation', 'solid waste', 'health'] },
  { regex: /\b(pothole|road|bridge|footpath|pavement|asphalt|collapse)\b/i, category: 'Roads and infrastructure', severity: 'Medium', deptHints: ['road', 'public works', 'pwd', 'infrastructure'] },
  { regex: /\b(theft|assault|unsafe|harass|crime|cctv|stray|danger)\b/i, category: 'Public safety', severity: 'High', deptHints: ['safety', 'police', 'security'] },
];

class ComplaintAIService {
  constructor({
    provider = new GeminiProvider(),
    aiRepo = DefaultAIRepository,
    complaintRepo = DefaultComplaintRepository,
    deptRepo = DefaultDepartmentRepository,
    notificationService = DefaultNotificationService,
  } = {}) {
    this.provider = provider;
    this.aiRepo = aiRepo;
    this.complaintRepo = complaintRepo;
    this.deptRepo = deptRepo;
    this.notificationService = notificationService;
  }

  _isDeptRole(role) {
    return role === ROLES.DEPARTMENT_OPERATOR || role === ROLES.DEPARTMENT_ADMIN;
  }

  async _assertCanView(complaint, user) {
    if (!complaint) throw new NotFoundError('Complaint not found.');
    if (user.role === ROLES.SUPER_ADMIN) return;
    if (complaint.submittedById === user.id) return;
    if (this._isDeptRole(user.role)) {
      if (complaint.assignedToId && complaint.assignedToId === user.id) return;
      const deptIds = await this.complaintRepo.getUserDepartmentIds(user.id);
      if (complaint.departmentId && deptIds.includes(complaint.departmentId)) return;
    }
    throw new AuthorizationError('You are not authorized to access this complaint analysis.');
  }

  async _assertCanStaffManage(complaint, user) {
    if (!complaint) throw new NotFoundError('Complaint not found.');
    if (user.role === ROLES.SUPER_ADMIN) return;
    if (this._isDeptRole(user.role)) {
      if (complaint.assignedToId && complaint.assignedToId === user.id) return;
      const deptIds = await this.complaintRepo.getUserDepartmentIds(user.id);
      if (complaint.departmentId && deptIds.includes(complaint.departmentId)) return;
      throw new AuthorizationError('You can only review or reanalyze complaints in your department.');
    }
    throw new AuthorizationError('Only authorized department staff or super_admin can perform this action.');
  }

  _buildFallbackAnalysis({ title, description, category }, departments = [], reason = 'Gemini unavailable') {
    const text = `${title || ''} ${description || ''} ${category || ''}`;
    let matchedRule = null;
    for (const rule of KEYWORD_RULES) {
      if (rule.regex.test(text)) {
        matchedRule = rule;
        break;
      }
    }

    const cat = matchedRule ? matchedRule.category : 'Other civic issues';
    const sev = matchedRule ? matchedRule.severity : 'Low';
    let dept = null;
    if (matchedRule && departments.length > 0) {
      dept =
        departments.find((d) =>
          matchedRule.deptHints.some((hint) => String(d.name || '').toLowerCase().includes(hint))
        ) || null;
    }

    return {
      category: cat,
      severity: sev,
      recommendedDepartmentId: dept ? dept.id : null,
      recommendedDepartmentName: dept ? dept.name : null,
      confidence: matchedRule ? 0.58 : 0.4,
      summary: `Advisory triage for "${String(title || 'Civic complaint').slice(0, 120)}".`,
      reasoning: `Deterministic keyword fallback used (${reason}). Requires human verification.`,
      recommendedAction:
        sev === 'Critical'
          ? 'Flagged for immediate human review. Contact emergency services (112) directly if life safety is at risk.'
          : 'Route to the appropriate municipal team for human review.',
      requiresHumanReview: true,
    };
  }

  async _runModelWithFallback(complaintInput, departments) {
    const started = Date.now();
    const prompt = buildClassificationPrompt({
      title: complaintInput.title,
      description: complaintInput.description,
      category: complaintInput.category,
      ward: complaintInput.ward,
      address: complaintInput.address,
      departments,
    });

    let rawOutput;
    let providerName = 'gemini';
    let modelName = this.provider.modelName;
    let processingStatus = 'completed';

    try {
      rawOutput = await this.provider.analyzeComplaint(prompt);
    } catch (err) {
      const safeCode = err?.code || 'AI_UNAVAILABLE';
      console.warn(`[ComplaintAIService] Fallback activated (${safeCode})`);
      providerName = 'deterministic-fallback';
      modelName = 'rule-based-v1';
      processingStatus = 'fallback';
      rawOutput = this._buildFallbackAnalysis(complaintInput, departments, safeCode);
    }

    const validated = ComplaintAIValidator.validateAIOutput(rawOutput, departments);
    return {
      ...validated,
      provider: providerName,
      model: modelName,
      processingStatus,
      processingTime: Date.now() - started,
    };
  }

  _sanitizeForCitizen(record) {
    if (!record) return null;
    return {
      id: record.id,
      complaintId: record.complaintId,
      isAdvisory: true,
      category: record.reviewedCategory || record.category,
      severity: record.reviewedSeverity || record.severity,
      priority: record.priority,
      recommendedDepartmentName: record.reviewedDepartmentName || record.department || null,
      summary: record.summary,
      recommendedAction: record.recommendedAction,
      requiresHumanReview: record.requiresHumanReview,
      reviewStatus: record.reviewStatus,
      processingStatus: record.processingStatus,
      createdAt: record.createdAt,
    };
  }

  async analyzeAdhoc(payload) {
    let departments = [];
    try {
      departments = await this.deptRepo.findAll();
    } catch {
      departments = [];
    }
    const result = await this._runModelWithFallback(payload, departments);
    return {
      isAdvisory: true,
      category: result.category,
      severity: result.severity,
      priority: result.priority,
      recommendedDepartmentId: result.recommendedDepartmentId,
      recommendedDepartmentName: result.recommendedDepartmentName,
      confidence: result.confidence,
      summary: result.summary,
      recommendedAction: result.recommendedAction,
      requiresHumanReview: result.requiresHumanReview,
      processingStatus: result.processingStatus,
    };
  }

  async analyzeAndPersist(complaint, { force = false } = {}) {
    if (!force) {
      const existing = await this.aiRepo.findLatestByComplaintId(complaint.id);
      if (existing) {
        return { analysis: existing, deduplicated: true };
      }
    }

    let departments = [];
    try {
      departments = await this.deptRepo.findAll();
    } catch {
      departments = [];
    }

    const result = await this._runModelWithFallback(complaint, departments);
    const saved = await this.aiRepo.createAnalysis({
      complaintId: complaint.id,
      ...result,
    });

    if (this.notificationService) {
      if (saved.severity === 'Critical' || saved.severity === 'High') {
        void this.notificationService.notifyAISeverity({ complaint, analysis: saved });
      }
      if (result.processingStatus === 'fallback') {
        void this.notificationService.notifyAIFallbackAlert({
          complaint,
          reason: result.model,
        });
      }
    }

    return { analysis: saved, deduplicated: false };
  }

  async analyzeComplaintSafe(complaint) {
    try {
      return await this.analyzeAndPersist(complaint, { force: false });
    } catch (err) {
      console.warn(`[ComplaintAIService] Non-blocking AI failure for complaint ${complaint?.id}: ${err?.message}`);
      return null;
    }
  }

  async getAnalysisForComplaint(complaintId, user) {
    const complaint = await this.complaintRepo.findById(complaintId);
    await this._assertCanView(complaint, user);

    const record = await this.aiRepo.findLatestByComplaintId(complaintId);
    if (!record) return null;

    if (user.role === ROLES.CITIZEN || user.role === ROLES.TOURIST) {
      return this._sanitizeForCitizen(record);
    }

    return {
      ...record,
      isAdvisory: true,
    };
  }

  async reanalyzeComplaint(complaintId, user) {
    const complaint = await this.complaintRepo.findById(complaintId);
    await this._assertCanStaffManage(complaint, user);

    const { analysis } = await this.analyzeAndPersist(complaint, { force: true });
    return {
      ...analysis,
      isAdvisory: true,
    };
  }

  async reviewAnalysis(complaintId, reviewPayload, user) {
    const complaint = await this.complaintRepo.findById(complaintId);
    await this._assertCanStaffManage(complaint, user);

    const existing = await this.aiRepo.findLatestByComplaintId(complaintId);
    if (!existing) {
      throw new NotFoundError('No AI analysis found for this complaint.');
    }

    if (reviewPayload.reviewedDepartmentId) {
      const dept = await this.deptRepo.findById(reviewPayload.reviewedDepartmentId);
      if (!dept) {
        throw new NotFoundError('Specified reviewed department not found.');
      }
    }

    const updated = await this.aiRepo.updateReview(existing.id, {
      ...reviewPayload,
      reviewedById: user.id,
    });

    return {
      ...updated,
      isAdvisory: true,
    };
  }

  async getAdminMetrics() {
    const stats = await this.aiRepo.getAdminStats();
    return {
      ...stats,
      service: this.provider.getStatus(),
    };
  }
}

module.exports = new ComplaintAIService();
module.exports.ComplaintAIService = ComplaintAIService;

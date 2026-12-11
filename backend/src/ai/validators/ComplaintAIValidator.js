'use strict';

const ValidationError = require('../../errors/ValidationError');
const { SUPPORTED_CATEGORIES, SEVERITY_LEVELS } = require('../prompts/complaint-classification');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SEVERITY_TO_PRIORITY = {
  Critical: 'urgent',
  High: 'high',
  Medium: 'medium',
  Low: 'low',
};

const DISPATCH_CLAIM_REGEX =
  /\b(emergency services (have been|were) (contacted|dispatched|alerted)|help (has been|is being) dispatched|ambulance dispatched|fire brigade dispatched)\b/gi;

function sanitizeAdvisoryText(text, fallback = '') {
  const str = typeof text === 'string' ? text.trim() : '';
  if (!str) return fallback;
  return str
    .replace(DISPATCH_CLAIM_REGEX, 'advisory triage logged for municipal review')
    .slice(0, 1200);
}

const ComplaintAIValidator = {
  assertUuid(value, label = 'id') {
    if (!value || typeof value !== 'string' || !UUID_REGEX.test(value)) {
      throw new ValidationError(`Invalid ${label} format.`);
    }
    return value;
  },

  validateAnalyzeBody(body = {}) {
    if (body.complaintId !== undefined && body.complaintId !== null) {
      return {
        complaintId: this.assertUuid(body.complaintId, 'complaintId'),
        force: Boolean(body.force),
      };
    }

    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (title.length < 3 || description.length < 5) {
      throw new ValidationError('Either complaintId or title and description are required.');
    }

    return {
      complaintId: null,
      title: title.slice(0, 200),
      description: description.slice(0, 2000),
      category: body.category ? String(body.category).trim().slice(0, 60) : 'other',
      ward: body.ward ? String(body.ward).trim().slice(0, 100) : '',
      address: body.address ? String(body.address).trim().slice(0, 200) : '',
    };
  },

  validateReviewBody(body = {}) {
    const reviewStatus = typeof body.reviewStatus === 'string' ? body.reviewStatus.trim() : '';
    if (!['accepted', 'corrected'].includes(reviewStatus)) {
      throw new ValidationError('reviewStatus must be "accepted" or "corrected".');
    }

    let reviewedCategory = null;
    if (body.reviewedCategory !== undefined && body.reviewedCategory !== null && body.reviewedCategory !== '') {
      const cat = String(body.reviewedCategory).trim();
      const matched = SUPPORTED_CATEGORIES.find((c) => c.toLowerCase() === cat.toLowerCase());
      if (!matched) {
        throw new ValidationError(`Invalid reviewedCategory. Allowed: ${SUPPORTED_CATEGORIES.join(', ')}`);
      }
      reviewedCategory = matched;
    }

    let reviewedSeverity = null;
    if (body.reviewedSeverity !== undefined && body.reviewedSeverity !== null && body.reviewedSeverity !== '') {
      const sev = String(body.reviewedSeverity).trim();
      const matched = SEVERITY_LEVELS.find((s) => s.toLowerCase() === sev.toLowerCase());
      if (!matched) {
        throw new ValidationError(`Invalid reviewedSeverity. Allowed: ${SEVERITY_LEVELS.join(', ')}`);
      }
      reviewedSeverity = matched;
    }

    let reviewedDepartmentId = null;
    if (
      body.reviewedDepartmentId !== undefined &&
      body.reviewedDepartmentId !== null &&
      body.reviewedDepartmentId !== ''
    ) {
      reviewedDepartmentId = this.assertUuid(body.reviewedDepartmentId, 'reviewedDepartmentId');
    }

    if (
      reviewStatus === 'corrected' &&
      !reviewedCategory &&
      !reviewedSeverity &&
      !reviewedDepartmentId
    ) {
      throw new ValidationError(
        'Corrected review requires at least one of reviewedCategory, reviewedSeverity, or reviewedDepartmentId.'
      );
    }

    const reviewNotes =
      body.reviewNotes !== undefined && body.reviewNotes !== null
        ? String(body.reviewNotes).trim().slice(0, 1000)
        : null;

    return {
      reviewStatus,
      reviewedCategory,
      reviewedSeverity,
      reviewedDepartmentId,
      reviewNotes,
    };
  },

  validateAIOutput(raw = {}, departments = []) {
    let requiresHumanReview = Boolean(raw.requiresHumanReview);
    const notes = [];

    // 1. Category
    const rawCat = typeof raw.category === 'string' ? raw.category.trim() : '';
    let category = SUPPORTED_CATEGORIES.find((c) => c.toLowerCase() === rawCat.toLowerCase());
    if (!category) {
      category = 'Other civic issues';
      requiresHumanReview = true;
      notes.push('Unrecognized AI category mapped to Other civic issues.');
    }

    // 2. Severity
    const rawSev = typeof raw.severity === 'string' ? raw.severity.trim() : '';
    let severity = SEVERITY_LEVELS.find((s) => s.toLowerCase() === rawSev.toLowerCase());
    if (!severity) {
      severity = 'Medium';
      requiresHumanReview = true;
      notes.push('Unrecognized AI severity defaulted to Medium.');
    }
    if (severity === 'Critical' || severity === 'High') {
      requiresHumanReview = true;
    }

    const priority = SEVERITY_TO_PRIORITY[severity] || 'medium';

    // 3. Department validation against real DB departments
    let recommendedDepartmentId = null;
    let recommendedDepartmentName = null;
    const deptById = new Map(departments.map((d) => [String(d.id), d]));
    const deptByName = new Map(departments.map((d) => [String(d.name).toLowerCase(), d]));

    if (raw.recommendedDepartmentId && deptById.has(String(raw.recommendedDepartmentId))) {
      const matched = deptById.get(String(raw.recommendedDepartmentId));
      recommendedDepartmentId = matched.id;
      recommendedDepartmentName = matched.name;
    } else if (raw.recommendedDepartmentName && deptByName.has(String(raw.recommendedDepartmentName).toLowerCase())) {
      const matched = deptByName.get(String(raw.recommendedDepartmentName).toLowerCase());
      recommendedDepartmentId = matched.id;
      recommendedDepartmentName = matched.name;
    } else if (raw.recommendedDepartmentId || raw.recommendedDepartmentName) {
      requiresHumanReview = true;
      notes.push('Model-recommended department did not match configured Supabase departments.');
    }

    // 4. Confidence
    let confidence = Number(raw.confidence);
    if (!Number.isFinite(confidence)) {
      confidence = 0.5;
      requiresHumanReview = true;
    } else {
      confidence = Math.min(1, Math.max(0, Number(confidence.toFixed(2))));
      if (confidence < 0.75) requiresHumanReview = true;
    }

    // 5. Text fields & emergency safety
    const summary = sanitizeAdvisoryText(raw.summary, 'Advisory complaint triage summary.');
    let reasoning = sanitizeAdvisoryText(
      raw.reasoning,
      'Classification generated from complaint metadata.'
    );
    if (notes.length > 0) {
      reasoning = `${reasoning} (${notes.join(' ')})`.slice(0, 1200);
    }

    let recommendedAction = sanitizeAdvisoryText(
      raw.recommendedAction,
      'Assign to the appropriate municipal team for human review.'
    );
    if (severity === 'Critical') {
      recommendedAction =
        `URGENT ADVISORY: Flagged for immediate human attention. If life or property is in immediate danger, contact emergency services (112 / Fire 101 / Ambulance 108) directly — Nashik One does not automatically dispatch emergency units. ${recommendedAction}`.slice(
          0,
          1200
        );
    }

    return {
      category,
      severity,
      priority,
      recommendedDepartmentId,
      recommendedDepartmentName,
      confidence,
      summary,
      reasoning,
      recommendedAction,
      requiresHumanReview,
    };
  },
};

module.exports = ComplaintAIValidator;

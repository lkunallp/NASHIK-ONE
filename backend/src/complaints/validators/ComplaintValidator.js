'use strict';

const ValidationError = require('../../errors/ValidationError');
const { COMPLAINT_STATUS } = require('../../constants/complaintStatus');

const VALID_CATEGORIES = new Set([
  'roads',
  'water',
  'electricity',
  'sanitation',
  'parks',
  'drainage',
  'streetlights',
  'encroachment',
  'noise',
  'other',
]);

const VALID_SEVERITIES = new Set(['low', 'medium', 'high', 'critical']);
const VALID_PRIORITIES = new Set(['low', 'medium', 'high', 'urgent']);
const VALID_STATUSES = new Set(Object.values(COMPLAINT_STATUS));
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function assertUuid(id, label = 'id') {
  if (!id || !UUID_RE.test(String(id))) {
    throw new ValidationError(`Invalid ${label} format. Expected UUID.`);
  }
}

function validateCreate(body = {}) {
  const errors = [];
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim().toLowerCase() : '';
  const ward = typeof body.ward === 'string' ? body.ward.trim() : '';
  const address = typeof body.address === 'string' ? body.address.trim() : '';

  if (title.length < 5 || title.length > 160) {
    errors.push({ field: 'title', message: 'Title must be between 5 and 160 characters.' });
  }
  if (description.length < 10 || description.length > 4000) {
    errors.push({ field: 'description', message: 'Description must be between 10 and 4000 characters.' });
  }
  if (!VALID_CATEGORIES.has(category)) {
    errors.push({ field: 'category', message: `Category must be one of: ${Array.from(VALID_CATEGORIES).join(', ')}.` });
  }
  if (!ward) {
    errors.push({ field: 'ward', message: 'Ward is required.' });
  }
  if (!address) {
    errors.push({ field: 'address', message: 'Address / location is required.' });
  }
  if (body.severity && !VALID_SEVERITIES.has(String(body.severity).toLowerCase())) {
    errors.push({ field: 'severity', message: 'Invalid severity level.' });
  }
  if (body.priority && !VALID_PRIORITIES.has(String(body.priority).toLowerCase())) {
    errors.push({ field: 'priority', message: 'Invalid priority level.' });
  }
  if (body.departmentId) {
    if (!UUID_RE.test(String(body.departmentId))) {
      errors.push({ field: 'departmentId', message: 'Invalid departmentId UUID.' });
    }
  }

  let lat = null;
  let lng = null;
  const hasLat = body.lat !== undefined && body.lat !== null && body.lat !== '';
  const hasLng = body.lng !== undefined && body.lng !== null && body.lng !== '';
  if (hasLat || hasLng) {
    lat = Number(body.lat);
    lng = Number(body.lng);
    if (
      !hasLat ||
      !hasLng ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      errors.push({
        field: 'coordinates',
        message: 'Both lat (-90..90) and lng (-180..180) must be valid numbers when provided.',
      });
    }
  }

  if (errors.length > 0) {
    throw new ValidationError('Invalid complaint payload.', errors);
  }

  return {
    title,
    description,
    category,
    subCategory: typeof body.subCategory === 'string' ? body.subCategory.trim() : null,
    ward,
    address,
    lat,
    lng,
    severity: body.severity ? String(body.severity).toLowerCase() : 'medium',
    priority: body.priority ? String(body.priority).toLowerCase() : 'medium',
    departmentId: body.departmentId || null,
    imageUrls: Array.isArray(body.imageUrls) ? body.imageUrls.slice(0, 5) : [],
  };
}

function validateUpdate(body = {}) {
  const patch = {};
  if (typeof body.title === 'string') {
    const t = body.title.trim();
    if (t.length < 5 || t.length > 160) throw new ValidationError('Title must be 5–160 characters.');
    patch.title = t;
  }
  if (typeof body.description === 'string') {
    const d = body.description.trim();
    if (d.length < 10 || d.length > 4000) throw new ValidationError('Description must be 10–4000 characters.');
    patch.description = d;
  }
  if (typeof body.ward === 'string' && body.ward.trim()) patch.ward = body.ward.trim();
  if (typeof body.address === 'string' && body.address.trim()) patch.address = body.address.trim();
  if (typeof body.subCategory === 'string') patch.subCategory = body.subCategory.trim();
  if (body.severity) {
    const s = String(body.severity).toLowerCase();
    if (!VALID_SEVERITIES.has(s)) throw new ValidationError('Invalid severity.');
    patch.severity = s;
  }
  if (body.priority) {
    const p = String(body.priority).toLowerCase();
    if (!VALID_PRIORITIES.has(p)) throw new ValidationError('Invalid priority.');
    patch.priority = p;
  }
  if (Object.keys(patch).length === 0) {
    throw new ValidationError('At least one updatable field is required.');
  }
  return patch;
}

function validateStatusUpdate(body = {}) {
  const status = typeof body.status === 'string' ? body.status.trim().toLowerCase() : '';
  if (!VALID_STATUSES.has(status)) {
    throw new ValidationError(`Invalid status. Allowed: ${Array.from(VALID_STATUSES).join(', ')}.`);
  }
  const notes = typeof body.notes === 'string' ? body.notes.trim() : '';
  if (notes.length > 1000) {
    throw new ValidationError('Notes must not exceed 1000 characters.');
  }
  return { status, notes };
}

function validateAssign(body = {}) {
  const departmentId = body.departmentId || undefined;
  const assignedToId = body.assignedToId || undefined;
  if (!departmentId && !assignedToId) {
    throw new ValidationError('Either departmentId or assignedToId is required.');
  }
  if (departmentId) assertUuid(departmentId, 'departmentId');
  if (assignedToId) assertUuid(assignedToId, 'assignedToId');
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  return { departmentId, assignedToId, reason };
}

module.exports = {
  VALID_CATEGORIES,
  VALID_STATUSES,
  assertUuid,
  validateCreate,
  validateUpdate,
  validateStatusUpdate,
  validateAssign,
};

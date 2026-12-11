'use strict';
const {
  pgTable,
  pgEnum,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  doublePrecision,
  jsonb,
  index,
  primaryKey,
} = require('drizzle-orm/pg-core');

// ─── Enums ────────────────────────────────────────────────────────────────────

const userRoleEnum = pgEnum('nashik_user_role', [
  'citizen',
  'tourist',
  'department_operator',
  'department_admin',
  'super_admin',
]);

const complaintStatusEnum = pgEnum('nashik_complaint_status', [
  'pending',
  'in_progress',
  'resolved',
  'rejected',
  'closed',
]);

const complaintCategoryEnum = pgEnum('nashik_complaint_category', [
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

const eventTypeEnum = pgEnum('nashik_complaint_event_type', [
  'STATUS_CHANGE',
  'COMMENT',
  'INTERNAL_NOTE',
  'AI_EVENT',
  'SYSTEM_EVENT',
]);

const visibilityEnum = pgEnum('nashik_complaint_visibility', [
  'PUBLIC',
  'STAFF',
  'ADMIN',
]);

const verificationStatusEnum = pgEnum('nashik_verification_status', [
  'pending',
  'verified',
  'failed',
]);

const notificationTypeEnum = pgEnum('nashik_notification_type', [
  'complaint',
  'announcement',
  'system',
]);

const departmentMemberRoleEnum = pgEnum('nashik_dept_member_role', [
  'head',
  'staff',
]);

const complaintMediaTypeEnum = pgEnum('nashik_complaint_media_type', [
  'image',
  'video',
  'document',
]);

// ─── Tables ───────────────────────────────────────────────────────────────────

// nashik_users — mirrors auth.users from Supabase Auth
const users = pgTable('nashik_users', {
  id: uuid('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone'),
  ward: text('ward'),
  bio: text('bio'),
  avatarUrl: text('avatar_url'),
  role: userRoleEnum('role').notNull().default('citizen'),
  language: text('language').notNull().default('en'),
  isVerified: boolean('is_verified').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('users_role_idx').on(t.role),
  index('users_ward_idx').on(t.ward),
]);

// nashik_user_credentials — stores hashed passwords and refresh tokens (separate from profile)
const userCredentials = pgTable('nashik_user_credentials', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  passwordHash: text('password_hash').notNull(),
  refreshTokenHash: text('refresh_token_hash'),     // bcrypt hash of latest refresh token
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});


// nashik_departments
const departments = pgTable('nashik_departments', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  description: text('description'),
  headId: uuid('head_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// nashik_department_members
const departmentMembers = pgTable('nashik_department_members', {
  departmentId: uuid('department_id').notNull().references(() => departments.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  role: departmentMemberRoleEnum('role').notNull().default('staff'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [primaryKey({ columns: [table.departmentId, table.userId] })]);

// nashik_complaints
const complaints = pgTable('nashik_complaints', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  category: complaintCategoryEnum('category').notNull(),
  subCategory: text('sub_category'),
  status: complaintStatusEnum('status').notNull().default('pending'),
  ward: text('ward').notNull(),
  address: text('address').notNull(),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  imageUrls: text('image_urls').array().default([]),
  submittedById: uuid('submitted_by_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  departmentId: uuid('department_id').references(() => departments.id, { onDelete: 'set null' }),
  assignedToId: uuid('assigned_to_id').references(() => users.id, { onDelete: 'set null' }),
  severity: text('severity').notNull().default('medium'),
  priority: text('priority').notNull().default('medium'),
  upvoteCount: integer('upvote_count').notNull().default(0),
  isDraft: boolean('is_draft').notNull().default(false),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => [
  index('complaints_status_idx').on(t.status),
  index('complaints_submitted_by_idx').on(t.submittedById),
  index('complaints_category_idx').on(t.category),
  index('complaints_department_idx').on(t.departmentId),
  index('complaints_assigned_to_idx').on(t.assignedToId),
]);

// nashik_complaint_media
const complaintMedia = pgTable('nashik_complaint_media', {
  id: uuid('id').primaryKey().defaultRandom(),
  complaintId: uuid('complaint_id').notNull().references(() => complaints.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  type: complaintMediaTypeEnum('type').notNull().default('image'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// nashik_complaint_updates (Unified Event Timeline)
const complaintUpdates = pgTable('nashik_complaint_updates', {
  id: uuid('id').primaryKey().defaultRandom(),
  complaintId: uuid('complaint_id').notNull().references(() => complaints.id, { onDelete: 'cascade' }),
  eventType: eventTypeEnum('event_type').notNull(),
  visibility: visibilityEnum('visibility').notNull().default('PUBLIC'),
  message: text('message').notNull(),
  previousStatus: complaintStatusEnum('previous_status'),
  status: complaintStatusEnum('status'),
  updatedById: uuid('updated_by_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('complaint_updates_complaint_id_idx').on(t.complaintId),
  index('complaint_updates_created_at_idx').on(t.createdAt),
]);

// nashik_complaint_assignments
const complaintAssignments = pgTable('nashik_complaint_assignments', {
  id: uuid('id').primaryKey().defaultRandom(),
  complaintId: uuid('complaint_id').notNull().references(() => complaints.id, { onDelete: 'cascade' }),
  departmentId: uuid('department_id').references(() => departments.id, { onDelete: 'set null' }),
  operatorId: uuid('operator_id').references(() => users.id, { onDelete: 'set null' }),
  assignedById: uuid('assigned_by_id').notNull().references(() => users.id, { onDelete: 'set null' }),
  assignmentType: text('assignment_type'),
  assignedReason: text('assigned_reason'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// nashik_complaint_verifications
const complaintVerifications = pgTable('nashik_complaint_verifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  complaintId: uuid('complaint_id').notNull().references(() => complaints.id, { onDelete: 'cascade' }),
  method: text('method').notNull(),
  status: verificationStatusEnum('status').notNull().default('pending'),
  verifiedAt: timestamp('verified_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// nashik_complaint_ai_analysis
const complaintAiAnalysis = pgTable('nashik_complaint_ai_analysis', {
  id: uuid('id').primaryKey().defaultRandom(),
  complaintId: uuid('complaint_id').notNull().references(() => complaints.id, { onDelete: 'cascade' }),
  provider: text('provider').notNull(),
  model: text('model'),
  summary: text('summary'),
  category: text('category'),
  subcategory: text('subcategory'),
  priority: text('priority'),
  severity: text('severity'),
  department: text('department'),
  recommendedDepartmentId: uuid('recommended_department_id').references(() => departments.id, { onDelete: 'set null' }),
  confidence: doublePrecision('confidence'),
  reasoning: text('reasoning'),
  recommendedAction: text('recommended_action'),
  requiresHumanReview: boolean('requires_human_review').notNull().default(true),
  processingStatus: text('processing_status').notNull().default('completed'),
  reviewStatus: text('review_status').notNull().default('pending'),
  reviewedById: uuid('reviewed_by_id').references(() => users.id, { onDelete: 'set null' }),
  reviewedCategory: text('reviewed_category'),
  reviewedSeverity: text('reviewed_severity'),
  reviewedDepartmentId: uuid('reviewed_department_id').references(() => departments.id, { onDelete: 'set null' }),
  reviewNotes: text('review_notes'),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  processingTime: integer('processing_time'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('ai_analysis_complaint_id_idx').on(t.complaintId),
  index('ai_analysis_review_status_idx').on(t.reviewStatus),
  index('ai_analysis_created_at_idx').on(t.createdAt),
]);

// nashik_complaint_upvotes
const complaintUpvotes = pgTable('nashik_complaint_upvotes', {
  complaintId: uuid('complaint_id').notNull().references(() => complaints.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [primaryKey({ columns: [table.complaintId, table.userId] })]);

// nashik_notifications
const notifications = pgTable('nashik_notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  message: text('message').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  type: notificationTypeEnum('type').notNull(),
  eventKey: text('event_key'),
  referenceId: uuid('reference_id'),
  complaintId: uuid('complaint_id').references(() => complaints.id, { onDelete: 'cascade' }),
  metadata: jsonb('metadata'),
  dedupeKey: text('dedupe_key'),
  readAt: timestamp('read_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('notifications_user_id_idx').on(t.userId),
  index('notifications_is_read_idx').on(t.isRead),
  index('notifications_created_at_idx').on(t.createdAt),
  index('notifications_complaint_id_idx').on(t.complaintId),
  index('notifications_dedupe_key_idx').on(t.dedupeKey),
]);

// nashik_notification_preferences
const notificationPreferences = pgTable('nashik_notification_preferences', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  complaintUpdates: boolean('complaint_updates').notNull().default(true),
  assignmentAlerts: boolean('assignment_alerts').notNull().default(true),
  aiCriticalAlerts: boolean('ai_critical_alerts').notNull().default(true),
  inAppEnabled: boolean('in_app_enabled').notNull().default(true),
  emailEnabled: boolean('email_enabled').notNull().default(false),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// ─── Smart City Services (Task 08) ────────────────────────────────────────────

const serviceCategories = pgTable('nashik_service_categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  icon: text('icon'),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

const busRoutes = pgTable('nashik_bus_routes', {
  id: uuid('id').primaryKey().defaultRandom(),
  routeCode: text('route_code').notNull().unique(),
  name: text('name').notNull(),
  sourceStop: text('source_stop').notNull(),
  destinationStop: text('destination_stop').notNull(),
  distanceKm: doublePrecision('distance_km'),
  estimatedDurationMin: integer('estimated_duration_min'),
  serviceStatus: text('service_status').notNull().default('static_schedule_only'),
  sourceAttribution: text('source_attribution').notNull().default('Provisional / Sample Data'),
  sourceUrl: text('source_url'),
  verificationStatus: text('verification_status').notNull().default('provisional'),
  isLive: boolean('is_live').notNull().default(false),
  lastVerifiedAt: timestamp('last_verified_at', { withTimezone: true }),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

const busStops = pgTable('nashik_bus_stops', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  area: text('area').notNull(),
  address: text('address'),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  sourceAttribution: text('source_attribution').notNull().default('Provisional / Sample Data'),
  sourceUrl: text('source_url'),
  verificationStatus: text('verification_status').notNull().default('provisional'),
  isLive: boolean('is_live').notNull().default(false),
  lastVerifiedAt: timestamp('last_verified_at', { withTimezone: true }),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

const busRouteStops = pgTable('nashik_bus_route_stops', {
  id: uuid('id').primaryKey().defaultRandom(),
  routeId: uuid('route_id').notNull().references(() => busRoutes.id, { onDelete: 'cascade' }),
  stopId: uuid('stop_id').notNull().references(() => busStops.id, { onDelete: 'cascade' }),
  stopOrder: integer('stop_order').notNull(),
  arrivalOffsetMin: integer('arrival_offset_min'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

const busSchedules = pgTable('nashik_bus_schedules', {
  id: uuid('id').primaryKey().defaultRandom(),
  routeId: uuid('route_id').notNull().references(() => busRoutes.id, { onDelete: 'cascade' }),
  direction: text('direction').notNull().default('outbound'),
  departureTime: text('departure_time').notNull(),
  frequencyMin: integer('frequency_min'),
  operatingDays: text('operating_days').notNull().default('Daily'),
  sourceAttribution: text('source_attribution').notNull().default('Provisional / Sample Data'),
  verificationStatus: text('verification_status').notNull().default('provisional'),
  lastVerifiedAt: timestamp('last_verified_at', { withTimezone: true }),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

const hotels = pgTable('nashik_hotels', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  category: text('category').notNull().default('standard'),
  area: text('area').notNull(),
  address: text('address').notNull(),
  contactPhone: text('contact_phone'),
  amenities: jsonb('amenities').notNull().default([]),
  externalBookingUrl: text('external_booking_url'),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  sourceAttribution: text('source_attribution').notNull().default('Provisional / Sample Data'),
  sourceUrl: text('source_url'),
  verificationStatus: text('verification_status').notNull().default('provisional'),
  isLive: boolean('is_live').notNull().default(false),
  lastVerifiedAt: timestamp('last_verified_at', { withTimezone: true }),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

const parkingLocations = pgTable('nashik_parking_locations', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  area: text('area').notNull(),
  address: text('address').notNull(),
  vehicleTypes: jsonb('vehicle_types').notNull().default([]),
  capacity: integer('capacity'),
  operatingHours: text('operating_hours'),
  feeInfo: text('fee_info'),
  contactPhone: text('contact_phone'),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  sourceAttribution: text('source_attribution').notNull().default('Provisional / Sample Data'),
  sourceUrl: text('source_url'),
  verificationStatus: text('verification_status').notNull().default('provisional'),
  isLive: boolean('is_live').notNull().default(false),
  lastVerifiedAt: timestamp('last_verified_at', { withTimezone: true }),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

const evChargingStations = pgTable('nashik_ev_charging_stations', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  operatorName: text('operator_name'),
  area: text('area').notNull(),
  address: text('address').notNull(),
  connectorTypes: jsonb('connector_types').notNull().default([]),
  powerRatingKw: doublePrecision('power_rating_kw'),
  connectorCount: integer('connector_count'),
  operatingHours: text('operating_hours'),
  contactPhone: text('contact_phone'),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  sourceAttribution: text('source_attribution').notNull().default('Provisional / Sample Data'),
  sourceUrl: text('source_url'),
  verificationStatus: text('verification_status').notNull().default('provisional'),
  isLive: boolean('is_live').notNull().default(false),
  lastVerifiedAt: timestamp('last_verified_at', { withTimezone: true }),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

const emergencyServices = pgTable('nashik_emergency_services', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  contactNumber: text('contact_number').notNull(),
  address: text('address'),
  area: text('area').notNull().default('Nashik'),
  operatingInfo: text('operating_info'),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  sourceAttribution: text('source_attribution').notNull().default('Government of India / Authoritative'),
  sourceUrl: text('source_url'),
  verificationStatus: text('verification_status').notNull().default('verified'),
  isLive: boolean('is_live').notNull().default(false),
  lastVerifiedAt: timestamp('last_verified_at', { withTimezone: true }),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

const simhasthaInfo = pgTable('nashik_simhastha_info', {
  id: uuid('id').primaryKey().defaultRandom(),
  category: text('category').notNull(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  details: text('details'),
  area: text('area'),
  address: text('address'),
  contactNumber: text('contact_number'),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  sourceAttribution: text('source_attribution').notNull().default('Provisional — Awaiting Official Simhastha 2027 Publication'),
  sourceUrl: text('source_url'),
  verificationStatus: text('verification_status').notNull().default('provisional'),
  isLive: boolean('is_live').notNull().default(false),
  lastVerifiedAt: timestamp('last_verified_at', { withTimezone: true }),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// ─── Exports ──────────────────────────────────────────────────────────────────

module.exports = {
  // Enums
  userRoleEnum,
  complaintStatusEnum,
  complaintCategoryEnum,
  eventTypeEnum,
  visibilityEnum,
  verificationStatusEnum,
  notificationTypeEnum,
  departmentMemberRoleEnum,
  complaintMediaTypeEnum,

  // Tables
  users,
  departments,
  departmentMembers,
  complaints,
  complaintMedia,
  complaintUpdates,
  complaintAssignments,
  complaintVerifications,
  complaintAiAnalysis,
  complaintUpvotes,
  notifications,
  notificationPreferences,
  userCredentials,
  serviceCategories,
  busRoutes,
  busStops,
  busRouteStops,
  busSchedules,
  hotels,
  parkingLocations,
  evChargingStations,
  emergencyServices,
  simhasthaInfo,
};

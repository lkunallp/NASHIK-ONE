'use strict';

/**
 * Municipal Department Constants
 *
 * Canonical list of Nashik Municipal Corporation departments.
 * Used for complaint routing, AI suggestions, and admin dashboards.
 */
const DEPARTMENTS = {
  ROADS: 'roads',
  WATER: 'water',
  ELECTRICITY: 'electricity',
  SANITATION: 'sanitation',
  PARKS: 'parks',
  DRAINAGE: 'drainage',
  STREETLIGHTS: 'streetlights',
  ENCROACHMENT: 'encroachment',
  NOISE: 'noise',
  OTHER: 'other',
};

/**
 * Human-readable display labels for each department.
 * Use in API responses and frontend rendering.
 */
const DEPARTMENT_LABELS = {
  [DEPARTMENTS.ROADS]: 'Roads & Infrastructure',
  [DEPARTMENTS.WATER]: 'Water Supply',
  [DEPARTMENTS.ELECTRICITY]: 'Electricity',
  [DEPARTMENTS.SANITATION]: 'Sanitation & Waste',
  [DEPARTMENTS.PARKS]: 'Parks & Gardens',
  [DEPARTMENTS.DRAINAGE]: 'Drainage & Sewage',
  [DEPARTMENTS.STREETLIGHTS]: 'Street Lighting',
  [DEPARTMENTS.ENCROACHMENT]: 'Encroachment',
  [DEPARTMENTS.NOISE]: 'Noise & Pollution',
  [DEPARTMENTS.OTHER]: 'General / Other',
};

/**
 * Returns the display label for a department key.
 * Falls back to the raw key if not found.
 * @param {string} dept
 * @returns {string}
 */
function getDepartmentLabel(dept) {
  return DEPARTMENT_LABELS[dept] || dept;
}

module.exports = { DEPARTMENTS, DEPARTMENT_LABELS, getDepartmentLabel };

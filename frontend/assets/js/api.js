/**
 * Nashik One — Centralized API Client
 * Connects to Express /api/v1 backend with JWT + HttpOnly refresh cookie support.
 */
(function (global) {
  'use strict';

  class ApiError extends Error {
    constructor(message, status, code, errors = []) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.code = code || 'API_ERROR';
      this.errors = errors;
    }
  }

  class ApiClient {
    constructor(baseUrl) {
      this.baseUrl = baseUrl || (global.NASHIK_CONFIG && global.NASHIK_CONFIG.API_BASE_URL) || 'http://localhost:5000/api/v1';
      this.isRefreshing = false;
      this.refreshQueue = [];
    }

    getAccessToken() {
      return localStorage.getItem('access_token');
    }

    setSession(accessToken, user) {
      if (accessToken) localStorage.setItem('access_token', accessToken);
      if (user) localStorage.setItem('user', JSON.stringify(user));
    }

    getStoredUser() {
      try {
        const raw = localStorage.getItem('user');
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    }

    clearSession() {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
      localStorage.removeItem('nashik_demo_mode');
    }

    async request(endpoint, options = {}) {
      const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
      };

      const token = this.getAccessToken();
      if (token && !options.skipAuth) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const config = {
        method: options.method || 'GET',
        headers,
        credentials: 'include',
      };

      if (options.body !== undefined) {
        config.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
      }

      let response = await fetch(`${this.baseUrl}${endpoint}`, config);

      if (response.status === 401 && !options.skipAuth && !options.isRetry) {
        const refreshed = await this._tryRefreshToken();
        if (refreshed) {
          config.headers['Authorization'] = `Bearer ${refreshed}`;
          response = await fetch(`${this.baseUrl}${endpoint}`, config);
        } else {
          this.clearSession();
          throw new ApiError('Session expired. Please sign in again.', 401, 'SESSION_EXPIRED');
        }
      }

      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok) {
        throw new ApiError(
          (payload && (payload.message || payload.error)) || `Request failed (${response.status})`,
          response.status,
          payload && payload.code,
          (payload && payload.errors) || []
        );
      }

      return payload;
    }

    async _tryRefreshToken() {
      if (this.isRefreshing) {
        return new Promise((resolve) => {
          this.refreshQueue.push(resolve);
        });
      }
      this.isRefreshing = true;
      try {
        const res = await fetch(`${this.baseUrl}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        });
        if (!res.ok) return null;
        const json = await res.json();
        const newToken = json && json.data && (json.data.accessToken || json.data.access_token);
        if (newToken) {
          localStorage.setItem('access_token', newToken);
        }
        this.refreshQueue.forEach((cb) => cb(newToken || null));
        this.refreshQueue = [];
        return newToken || null;
      } catch {
        this.refreshQueue.forEach((cb) => cb(null));
        this.refreshQueue = [];
        return null;
      } finally {
        this.isRefreshing = false;
      }
    }

    get(endpoint, options = {})    { return this.request(endpoint, { ...options, method: 'GET' }); }
    post(endpoint, body, opt = {}) { return this.request(endpoint, { ...opt, method: 'POST', body }); }
    patch(endpoint, body, opt = {}){ return this.request(endpoint, { ...opt, method: 'PATCH', body }); }
    delete(endpoint, opt = {})     { return this.request(endpoint, { ...opt, method: 'DELETE' }); }

    // ── Verified Backend Endpoints (/api/v1) ─────────────────────────────
    async checkHealth()         { return this.get('/health', { skipAuth: true }); }
    async checkDatabaseHealth() { return this.get('/health/database', { skipAuth: true }); }

    async login(email, password) {
      const res = await this.post('/auth/login', { email, password }, { skipAuth: true });
      const data = res.data || res;
      const token = data.accessToken || data.access_token;
      const user = data.user || data;
      this.setSession(token, user);
      return user;
    }

    async register(payload) {
      return this.post('/auth/register', payload, { skipAuth: true });
    }

    async getMe() {
      const res = await this.get('/auth/me');
      return (res && res.data && res.data.user) || (res && res.data) || res;
    }

    async logout() {
      try {
        await this.post('/auth/logout', {});
      } catch {
        // Clear local session even if backend is unreachable
      } finally {
        this.clearSession();
      }
    }

    isDemoMode() {
      return localStorage.getItem('nashik_demo_mode') === '1' && !this.getAccessToken();
    }

    // ── Verified Complaint Management Endpoints (/api/v1/complaints) ──────
    async getComplaints(params = {}) {
      const qs = new URLSearchParams();
      if (params.page) qs.set('page', String(params.page));
      if (params.limit) qs.set('limit', String(params.limit));
      if (params.status && params.status !== 'all') qs.set('status', params.status);
      if (params.category && params.category !== 'all') qs.set('category', params.category);
      if (params.departmentId) qs.set('departmentId', params.departmentId);
      if (params.search) qs.set('search', params.search);
      const query = qs.toString();
      return this.get(`/complaints${query ? `?${query}` : ''}`);
    }

    async getComplaintStats() {
      return this.get('/complaints/stats');
    }

    async createComplaint(payload) {
      return this.post('/complaints', payload);
    }

    async getComplaintById(id) {
      return this.get(`/complaints/${encodeURIComponent(id)}`);
    }

    async getComplaintTimeline(id) {
      return this.get(`/complaints/${encodeURIComponent(id)}/timeline`);
    }

    async updateComplaint(id, patch) {
      return this.patch(`/complaints/${encodeURIComponent(id)}`, patch);
    }

    async updateComplaintStatus(id, status, notes) {
      return this.patch(`/complaints/${encodeURIComponent(id)}/status`, { status, notes });
    }

    async assignComplaint(id, payload) {
      return this.patch(`/complaints/${encodeURIComponent(id)}/assign`, payload);
    }

    // ── Department Endpoints (/api/v1/departments) ──────────────────────
    async getMyDepartments() {
      return this.get('/departments/me');
    }

    async getDepartments() {
      return this.get('/departments');
    }

    async getDepartmentById(id) {
      return this.get(`/departments/${encodeURIComponent(id)}`);
    }

    async getDepartmentMembers(id) {
      return this.get(`/departments/${encodeURIComponent(id)}/members`);
    }

    async getDepartmentStats(id) {
      return this.get(`/departments/${encodeURIComponent(id)}/stats`);
    }

    async getDepartmentPerformance(id) {
      return this.get(`/departments/${encodeURIComponent(id)}/performance`);
    }

    async getDepartmentComplaints(id, params = {}) {
      const qs = new URLSearchParams();
      if (params.page) qs.set('page', String(params.page));
      if (params.limit) qs.set('limit', String(params.limit));
      if (params.status && params.status !== 'all') qs.set('status', params.status);
      if (params.category && params.category !== 'all') qs.set('category', params.category);
      if (params.search) qs.set('search', params.search);
      const query = qs.toString();
      return this.get(`/departments/${encodeURIComponent(id)}/complaints${query ? `?${query}` : ''}`);
    }

    async addDepartmentNote(id, complaintId, message) {
      return this.post(
        `/departments/${encodeURIComponent(id)}/complaints/${encodeURIComponent(complaintId)}/notes`,
        { message }
      );
    }

    async getDepartmentAssignments(id, complaintId) {
      return this.get(
        `/departments/${encodeURIComponent(id)}/complaints/${encodeURIComponent(complaintId)}/assignments`
      );
    }

    // ── Admin Endpoints (/api/v1/admin) ─────────────────────────────────
    async getAdminOverview() {
      return this.get('/admin/overview');
    }

    async getAdminUsers(params = {}) {
      const qs = new URLSearchParams();
      if (params.page) qs.set('page', String(params.page));
      if (params.limit) qs.set('limit', String(params.limit));
      if (params.role && params.role !== 'all') qs.set('role', params.role);
      if (params.search) qs.set('search', params.search);
      const query = qs.toString();
      return this.get(`/admin/users${query ? `?${query}` : ''}`);
    }

    async getAdminUserById(id) {
      return this.get(`/admin/users/${encodeURIComponent(id)}`);
    }

    async updateAdminUserRole(id, role) {
      return this.patch(`/admin/users/${encodeURIComponent(id)}/role`, { role });
    }

    async getAdminDepartments() {
      return this.get('/admin/departments');
    }

    async createAdminDepartment(payload) {
      return this.post('/admin/departments', payload);
    }

    async updateAdminDepartment(id, payload) {
      return this.patch(`/admin/departments/${encodeURIComponent(id)}`, payload);
    }

    async getAdminComplaints(params = {}) {
      const qs = new URLSearchParams();
      if (params.page) qs.set('page', String(params.page));
      if (params.limit) qs.set('limit', String(params.limit));
      if (params.status && params.status !== 'all') qs.set('status', params.status);
      if (params.category && params.category !== 'all') qs.set('category', params.category);
      if (params.departmentId) qs.set('departmentId', params.departmentId);
      if (params.search) qs.set('search', params.search);
      const query = qs.toString();
      return this.get(`/admin/complaints${query ? `?${query}` : ''}`);
    }

    async getAdminActivity(params = {}) {
      const qs = new URLSearchParams();
      if (params.page) qs.set('page', String(params.page));
      if (params.limit) qs.set('limit', String(params.limit));
      const query = qs.toString();
      return this.get(`/admin/activity${query ? `?${query}` : ''}`);
    }

    // ── AI Intelligence Endpoints (/api/v1/ai) ──────────────────────────
    async analyzeComplaint(payload) {
      return this.post('/ai/analyze-complaint', payload);
    }

    async getComplaintAIAnalysis(complaintId) {
      return this.get(`/ai/complaints/${encodeURIComponent(complaintId)}/analysis`);
    }

    async reanalyzeComplaint(complaintId) {
      return this.post(`/ai/complaints/${encodeURIComponent(complaintId)}/reanalyze`, {});
    }

    async reviewComplaintAI(complaintId, payload) {
      return this.patch(`/ai/complaints/${encodeURIComponent(complaintId)}/review`, payload);
    }

    async getAdminAIMetrics() {
      return this.get('/ai/admin/metrics');
    }

    // ── Notification Endpoints (/api/v1/notifications) ──────────────────
    async getNotifications(params = {}) {
      const qs = new URLSearchParams();
      if (params.page) qs.set('page', String(params.page));
      if (params.limit) qs.set('limit', String(params.limit));
      if (params.unreadOnly) qs.set('unreadOnly', 'true');
      if (params.type && params.type !== 'all') qs.set('type', params.type);
      const query = qs.toString();
      return this.get(`/notifications${query ? `?${query}` : ''}`);
    }

    async getUnreadNotificationCount() {
      return this.get('/notifications/unread-count');
    }

    async markNotificationRead(id) {
      return this.patch(`/notifications/${encodeURIComponent(id)}/read`, {});
    }

    async markAllNotificationsRead() {
      return this.patch('/notifications/read-all', {});
    }

    async deleteNotification(id) {
      return this.delete(`/notifications/${encodeURIComponent(id)}`);
    }

    async getNotificationPreferences() {
      return this.get('/notifications/preferences');
    }

    async updateNotificationPreferences(payload) {
      return this.patch('/notifications/preferences', payload);
    }

    // ── Smart City Services Endpoints (/api/v1/services) ─────────────────
    async getServicesOverview() {
      return this.get('/services', { skipAuth: true });
    }

    async getServiceList(endpoint, params = {}) {
      const qs = new URLSearchParams();
      if (params.page) qs.set('page', String(params.page));
      if (params.limit) qs.set('limit', String(params.limit));
      if (params.search) qs.set('search', params.search);
      if (params.category && params.category !== 'all') qs.set('category', params.category);
      if (params.area) qs.set('area', params.area);
      if (params.source) qs.set('source', params.source);
      if (params.destination) qs.set('destination', params.destination);
      if (params.routeId) qs.set('routeId', params.routeId);
      const query = qs.toString();
      return this.get(`/services/${endpoint}${query ? `?${query}` : ''}`, { skipAuth: true });
    }

    async getServiceDetail(endpoint, id) {
      return this.get(`/services/${endpoint}/${encodeURIComponent(id)}`, { skipAuth: true });
    }

    async createServiceRecord(moduleKey, payload) {
      return this.post(`/services/manage/${encodeURIComponent(moduleKey)}`, payload);
    }

    async updateServiceRecord(moduleKey, id, patch) {
      return this.patch(`/services/manage/${encodeURIComponent(moduleKey)}/${encodeURIComponent(id)}`, patch);
    }

    async getNearbyServices(params = {}) {
      const qs = new URLSearchParams();
      if (params.lat !== undefined) qs.set('lat', String(params.lat));
      if (params.lng !== undefined) qs.set('lng', String(params.lng));
      if (params.radius !== undefined) qs.set('radius', String(params.radius));
      if (params.category && params.category !== 'all') qs.set('category', params.category);
      if (params.search) qs.set('search', params.search);
      if (params.limit) qs.set('limit', String(params.limit));
      return this.get(`/services/nearby?${qs.toString()}`, { skipAuth: true });
    }
  }

  global.ApiError = ApiError;
  global.api = new ApiClient();
})(window);

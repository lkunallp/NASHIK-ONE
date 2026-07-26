/**
 * API Wrapper for Next.js REST Backend
 * Handles JWT Authentication, Token Refresh, and Fetch logic.
 */
class ApiClient {
  constructor(baseUrl = 'http://localhost:5000/api') {
    this.baseUrl = baseUrl;
    this.isRefreshing = false;
    this.refreshQueue = [];
  }

  getAccessToken() {
    return localStorage.getItem('access_token');
  }

  getRefreshToken() {
    return localStorage.getItem('refresh_token');
  }

  setTokens(access, refresh) {
    if (access) localStorage.setItem('access_token', access);
    if (refresh) localStorage.setItem('refresh_token', refresh);
  }

  clearTokens() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
  }

  async fetch(endpoint, options = {}) {
    let token = this.getAccessToken();
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token && !options.skipAuth) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers,
    };

    let response = await fetch(`${this.baseUrl}${endpoint}`, config);

    // Handle Token Expiry
    if (response.status === 401 && !options.skipAuth && !options.isRetry) {
      if (this.isRefreshing) {
        // Wait for the current refresh to finish, then retry
        return new Promise(resolve => {
          this.refreshQueue.push((newToken) => {
            config.headers['Authorization'] = `Bearer ${newToken}`;
            config.isRetry = true;
            resolve(fetch(`${this.baseUrl}${endpoint}`, config).then(res => res.json()));
          });
        });
      }

      this.isRefreshing = true;
      try {
        const refreshResponse = await fetch(`${this.baseUrl}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: this.getRefreshToken() })
        });

        if (!refreshResponse.ok) {
          throw new Error('Refresh failed');
        }

        const data = await refreshResponse.json();
        this.setTokens(data.access_token, data.refresh_token);
        
        // Retry current request
        config.headers['Authorization'] = `Bearer ${data.access_token}`;
        config.isRetry = true;
        
        // Process queue
        this.refreshQueue.forEach(cb => cb(data.access_token));
        this.refreshQueue = [];
        
        response = await fetch(`${this.baseUrl}${endpoint}`, config);
      } catch (err) {
        this.refreshQueue = [];
        this.clearTokens();
        window.location.href = '/login.html';
        throw new Error('Session expired');
      } finally {
        this.isRefreshing = false;
      }
    }

    if (!response.ok) {
      let errData;
      try { errData = await response.json(); } catch(e) {}
      throw new Error(errData?.error || `HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  }

  // --- Auth Endpoints ---
  
  async login(email, password) {
    const data = await this.fetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuth: true
    });
    this.setTokens(data.access_token, data.refresh_token);
    localStorage.setItem('user', JSON.stringify(data.user));
    return data.user;
  }

  async register(name, email, password) {
    const data = await this.fetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
      skipAuth: true
    });
    this.setTokens(data.access_token, data.refresh_token);
    localStorage.setItem('user', JSON.stringify(data.user));
    return data.user;
  }

  logout() {
    this.clearTokens();
    window.location.href = '/login.html';
  }

  // --- Data Endpoints ---

  async getDashboardStats() {
    return this.fetch('/dashboard/stats');
  }

  async getComplaints(page = 1) {
    return this.fetch(`/complaints?page=${page}`);
  }

  async getComplaint(id) {
    return this.fetch(`/complaints/${id}`);
  }

  async createComplaint(data) {
    return this.fetch('/complaints', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }
  
  async getNotifications() {
    return this.fetch('/notifications');
  }
}

window.api = new ApiClient();

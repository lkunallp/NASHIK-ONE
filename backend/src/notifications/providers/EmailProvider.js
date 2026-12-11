'use strict';

class EmailProvider {
  constructor(config = {}) {
    this.enabled = config.enabled ?? process.env.EMAIL_ENABLED === 'true';
    this.host = config.host ?? process.env.EMAIL_HOST ?? '';
    this.from = config.from ?? process.env.EMAIL_FROM ?? '';
    this.transport = config.transport || null;
  }

  isConfigured() {
    return Boolean(this.enabled && this.host && this.from);
  }

  getStatus() {
    return {
      enabled: Boolean(this.enabled),
      configured: this.isConfigured(),
      provider: this.isConfigured() ? 'smtp' : 'disabled',
    };
  }

  async sendEmail({ to, subject, text }) {
    if (!this.isConfigured() || !to) {
      return { sent: false, skipped: true, reason: 'Email provider disabled or unconfigured.' };
    }
    if (!this.transport || typeof this.transport.sendMail !== 'function') {
      return { sent: false, skipped: true, reason: 'No SMTP transport configured.' };
    }
    try {
      await this.transport.sendMail({ from: this.from, to, subject, text });
      return { sent: true };
    } catch (err) {
      return { sent: false, error: err.message };
    }
  }
}

module.exports = { EmailProvider };

'use strict';

const { GoogleGenerativeAI } = require('@google/generative-ai');
const env = require('../../config/env');

class GeminiProviderError extends Error {
  constructor(code, message, statusCode = 503) {
    super(message);
    this.name = 'GeminiProviderError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

class GeminiProvider {
  constructor({ apiKey, modelName, timeoutMs, clientFactory } = {}) {
    this.apiKey = apiKey !== undefined ? apiKey : env.GEMINI_API_KEY;
    this.modelName = modelName || env.GEMINI_MODEL || 'gemini-2.0-flash';
    this.timeoutMs = timeoutMs || env.GEMINI_TIMEOUT_MS || 8000;
    this.clientFactory = clientFactory || ((key) => new GoogleGenerativeAI(key));
  }

  isConfigured() {
    return Boolean(this.apiKey && String(this.apiKey).trim().length > 0);
  }

  getStatus() {
    return {
      provider: 'gemini',
      model: this.modelName,
      configured: this.isConfigured(),
    };
  }

  async analyzeComplaint(prompt) {
    if (!this.isConfigured()) {
      throw new GeminiProviderError('AI_KEY_MISSING', 'Gemini API key is not configured.', 503);
    }

    const genAI = this.clientFactory(String(this.apiKey).trim());
    const model = genAI.getGenerativeModel({
      model: this.modelName,
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    let timer;
    try {
      const result = await Promise.race([
        model.generateContent(prompt),
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            reject(new GeminiProviderError('AI_TIMEOUT', 'Gemini request timed out.', 504));
          }, this.timeoutMs);
        }),
      ]);

      const rawText = result?.response?.text ? result.response.text() : '';
      if (!rawText || typeof rawText !== 'string') {
        throw new GeminiProviderError('AI_EMPTY_RESPONSE', 'Gemini returned an empty response.', 502);
      }

      const cleaned = rawText
        .trim()
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();

      try {
        return JSON.parse(cleaned);
      } catch {
        throw new GeminiProviderError('AI_INVALID_JSON', 'Gemini returned invalid JSON.', 502);
      }
    } catch (err) {
      if (err instanceof GeminiProviderError) throw err;
      const msg = String(err?.message || '').toLowerCase();
      if (err?.status === 429 || msg.includes('429') || msg.includes('quota') || msg.includes('rate')) {
        throw new GeminiProviderError('AI_RATE_LIMITED', 'Gemini API quota or rate limit exceeded.', 429);
      }
      if (err?.status === 404 || msg.includes('not found') || msg.includes('model')) {
        throw new GeminiProviderError('AI_MODEL_UNAVAILABLE', 'Configured Gemini model is unavailable.', 503);
      }
      throw new GeminiProviderError('AI_UNAVAILABLE', 'Gemini AI service is currently unavailable.', 503);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}

module.exports = {
  GeminiProvider,
  GeminiProviderError,
};

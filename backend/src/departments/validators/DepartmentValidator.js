'use strict';

const ValidationError = require('../../errors/ValidationError');
const { assertUuid } = require('../../complaints/validators/ComplaintValidator');

function validateNote(body = {}) {
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (message.length < 2 || message.length > 1000) {
    throw new ValidationError('Internal note must be between 2 and 1000 characters.');
  }
  return { message };
}

module.exports = { assertUuid, validateNote };

import crypto from 'node:crypto';

const KEY_LENGTH = 32;

export function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, KEY_LENGTH).toString('hex');
}

export function verifyPassword(password, salt, expectedHash) {
  const calculated = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');

  if (calculated.length !== expected.length) return false;
  return crypto.timingSafeEqual(calculated, expected);
}

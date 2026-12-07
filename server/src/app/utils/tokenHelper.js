import jwt from 'jsonwebtoken';
import { envVars } from '../config/env.js';

export function createToken(payload, secret = envVars.JWT_ACCESS_SECRET, expiresIn = envVars.JWT_ACCESS_EXPIRES_IN) {
  return jwt.sign(payload, secret, { expiresIn });
}

export function verifyToken(token, secret = envVars.JWT_ACCESS_SECRET) {
  return jwt.verify(token, secret);
}

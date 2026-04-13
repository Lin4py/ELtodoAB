import crypto from 'crypto';

/**
 * Genera un token de verificación criptográficamente seguro
 * Usa crypto.randomBytes en lugar de Math.random()
 * @returns Token hexadecimal de 32 caracteres
 */
export const generateVerificationToken = (): string => {
  return crypto.randomBytes(32).toString('hex');
};

/**
 * Hash un token para almacenamiento seguro en la base de datos
 * @param token Token sin hash
 * @returns Token hasheado con SHA256
 */
export const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

/**
 * Verifica un token comparándolo con su versión hasheada
 * @param token Token sin hash
 * @param hashedToken Token hasheado almacenado
 * @returns true si el token coincide
 */
export const verifyToken = (token: string, hashedToken: string): boolean => {
  return hashToken(token) === hashedToken;
};

export default {
  generateVerificationToken,
  hashToken,
  verifyToken
};

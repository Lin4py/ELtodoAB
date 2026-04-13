import jwt from 'jsonwebtoken';
import { SignOptions } from 'jsonwebtoken';

const JWT_SECRET = 'your_secret_key_development_production';

// Obtener tiempo de expiración desde env (en minutos)
const getJwtExpiry = (): string | number => {
  const minutes = parseInt(process.env.JWT_EXPIRY_MINUTES || '1440'); // 1440 min = 24 horas por defecto
  return minutes * 60; // Convertir a segundos para jwt.sign
};

export const generateToken = (userId: string, sessionToken?: string): string => {
  const options: SignOptions = { expiresIn: getJwtExpiry() as number };
  return jwt.sign({ userId, sessionToken }, JWT_SECRET, options);
};

export const verifyToken = (token: string): { userId: string; sessionToken?: string } => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; sessionToken?: string };
    return decoded;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
};

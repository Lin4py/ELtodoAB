import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';
import { db } from '../config/firebase';
import { User } from '../models/types';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  sessionToken?: string;
  body: any;
  params: any;
  query: any;
}

export const authMiddleware = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing or invalid authorization header' });
      return;
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    
    req.userId = decoded.userId;

    // Validar que el sessionToken en la BD coincida (sesión activa)
    const userDoc = await db.collection('users').doc(req.userId).get();
    if (!userDoc.exists) {
      res.status(401).json({ error: 'User not found' });
      return;
    }

    const userData = userDoc.data() as User;
    
    // Verificar que el sessionToken coincida (que la sesión no fue cerrada)
    if (!userData.sessionToken || userData.sessionToken !== decoded.sessionToken) {
      res.status(401).json({ error: 'Session expired. Please login again.' });
      return;
    }

    req.sessionToken = userData.sessionToken;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Unauthorized' });
  }
};

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction): void => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
};

import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import {
  registerUser,
  loginUser,
  loginWithAccessToken,
  verifyAccessCode,
  resendVerificationToken,
  verifyEmail,
  getProfile,
  updateProfile,
  deleteUser,
  logout
} from '../controllers/userController';

const router = Router();

// Rutas públicas
router.post('/register', registerUser);
router.post('/verify-email', verifyEmail);
router.get('/verify-email', verifyEmail);
router.post('/verify-access', verifyAccessCode);
router.post('/resend-verification', resendVerificationToken);
router.post('/login', loginUser);
router.post('/login/access-token', loginWithAccessToken);

// Rutas protegidas
router.get('/profile', authMiddleware, getProfile);
router.put('/profile', authMiddleware, updateProfile);
router.delete('/account', authMiddleware, deleteUser);
router.post('/logout', authMiddleware, logout);

export default router;

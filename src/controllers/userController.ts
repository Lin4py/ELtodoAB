import { Response } from 'express';
import crypto from 'crypto';
import { db } from '../config/firebase';
import { generateToken } from '../utils/jwt';
import { generateVerificationToken, hashToken } from '../utils/tokenUtils';
import { sendVerificationEmail, sendTokenExpiredEmail } from '../utils/emailService';
import { User, AuthRequest, RegisterRequest, VerifyEmailRequest } from '../models/types';
import { AuthenticatedRequest } from '../middleware/auth';

// Función para generar un token único de acceso (criptográficamente seguro)
const generateAccessToken = (): string => {
  return crypto.randomBytes(32).toString('hex');
};

export const registerUser = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { email, name } = req.body as RegisterRequest;

    if (!email || !name) {
      res.status(400).json({ error: 'Email and name are required' });
      return;
    }

    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ error: 'Invalid email format' });
      return;
    }

    // Verificar si el usuario ya existe
    const existingUser = await db.collection('users').where('email', '==', email).limit(1).get();

    if (!existingUser.empty) {
      res.status(400).json({ error: 'User already exists' });
      return;
    }

    // Generar token de verificación de registro (válido por tiempo configurable)
    const verificationToken = generateVerificationToken();
    const tokenExpiryMinutes = parseInt(process.env.TOKEN_EXPIRY_MINUTES || '24');
    const verificationTokenExpires = new Date(Date.now() + tokenExpiryMinutes * 60 * 1000);
    const verificationTokenHashed = hashToken(verificationToken);

    // Generar token único de acceso
    const accessToken = generateAccessToken();

    // Crear nuevo usuario (sin verificación inicial)
    const newUser: User = {
      id: '',
      email,
      name,
      accessToken,
      active: true, // Usuario activo por defecto
      isVerified: false, // Email sin verificar inicialmente
      verificationToken: verificationTokenHashed, // Token de verificación de registro
      verificationTokenExpires,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const userRef = await db.collection('users').add(newUser);
    newUser.id = userRef.id;

    // Enviar email de verificación de registro
    try {
      await sendVerificationEmail(email, name, verificationToken);
      console.log(`Email de verificación de registro enviado a ${email}`);
    } catch (emailError) {
      console.error(`Error enviando email de verificación a ${email}:`, emailError);
      // Log el error pero no falles el registro - el usuario puede solicitar reenvío
    }

    res.status(201).json({
      message: 'User registered successfully. Please verify your email to complete registration.',
      accessToken: accessToken, // Token único para compartir/acceder
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        isVerified: false
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
};

export const verifyEmail = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    // Aceptar tanto `verificationToken` como `token` (desde body o query)
    const body = req.body as any;
    const email = body?.email || req.query?.email;
    const verificationToken = (body?.verificationToken || body?.token || req.query?.token || '').toString().trim();

    if (!email || !verificationToken) {
      res.status(400).json({ error: 'Email and verification token are required' });
      return;
    }

    // Buscar usuario por email
    const userQuery = await db.collection('users').where('email', '==', email).limit(1).get();

    if (userQuery.empty) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const userDoc = userQuery.docs[0];
    const userData = userDoc.data() as User;

    // Verificar si el usuario ya está verificado
    if (userData.isVerified) {
      res.status(400).json({ error: 'Email already verified' });
      return;
    }

    // Verificar si el token existe y no ha expirado
    if (!userData.verificationToken || !userData.verificationTokenExpires) {
      res.status(400).json({ error: 'No verification token found' });
      return;
    }

    // Verificar expiración del token
    // Firestore may return a Timestamp; convert to Date if needed
    const expiresRaw: any = userData.verificationTokenExpires;
    const expiresDate = expiresRaw && typeof expiresRaw.toDate === 'function' ? expiresRaw.toDate() : new Date(expiresRaw);
    if (new Date() > expiresDate) {
      res.status(400).json({ error: 'Verification token has expired' });
      return;
    }

    // Verificar que el token coincida (comparar hashes)
    const hashedToken = hashToken(verificationToken);
    if (hashedToken !== userData.verificationToken) {
      // Log mínimo para diagnóstico (no mostrar token completo en logs)
      console.warn('Verification token mismatch for', email, 'computedHashEndsWith=', hashedToken.slice(-8), 'storedHashEndsWith=', (userData.verificationToken || '').toString().slice(-8));
      res.status(400).json({ error: 'Invalid verification token' });
      return;
    }

    // Actualizar usuario como verificado
    await db.collection('users').doc(userDoc.id).update({
      isVerified: true,
      verificationToken: null, // Limpiar token usado
      verificationTokenExpires: null, // Limpiar expiración
      updatedAt: new Date()
    });

    // Generar sessionToken y JWT para login automático
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const jwtToken = generateToken(userDoc.id, sessionToken);

    // Guardar sessionToken en la BD
    await db.collection('users').doc(userDoc.id).update({
      sessionToken,
      updatedAt: new Date()
    });

    // Si la request fue vía GET (click en email), redirigir al frontend con indicador y token
    const isGet = (req.method || '').toUpperCase() === 'GET';
    if (isGet) {
      // Intentar leer FRONTEND URL desde functions.config o env
      let frontend = process.env.FRONTEND_URL || 'https://el-todo-ab.web.app';
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const functions = require('firebase-functions');
        const cfg = functions.config && functions.config();
        if (cfg && cfg.app && cfg.app.frontend_url) frontend = cfg.app.frontend_url;
      } catch (e) {
        // no-op
      }

      // Incluir token de sesión JWT en la URL para login automático
      const redirectUrl = `${frontend.replace(/\/$/, '')}/login?verified=true&email=${encodeURIComponent(userData.email)}&token=${jwtToken}`;
      res.redirect(302, redirectUrl);
      return;
    }

    res.status(200).json({
      message: 'Email verified successfully',
      user: {
        id: userDoc.id,
        email: userData.email,
        name: userData.name,
        isVerified: true
      }
    });
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({ error: 'Email verification failed' });
  }
};

export const loginUser = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { email } = req.body as AuthRequest;

    if (!email) {
      res.status(400).json({ error: 'Email is required' });
      return;
    }

    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ error: 'Invalid email format' });
      return;
    }

    // Buscar usuario por email
    const userSnapshot = await db.collection('users').where('email', '==', email).limit(1).get();

    if (userSnapshot.empty) {
      res.status(404).json({ error: 'User not found. Please register first.' });
      return;
    }

    const userData = userSnapshot.docs[0].data() as User;
    const userId = userSnapshot.docs[0].id;

    // Verificar que el usuario esté verificado
    // También verificar si el token de verificación existe y NO ha expirado
    let hasExpiredToken = false;
    if (userData.verificationTokenExpires) {
      const expiresRaw: any = userData.verificationTokenExpires;
      const expiresDate = typeof expiresRaw.toDate === 'function' ? expiresRaw.toDate() : new Date(expiresRaw);
      hasExpiredToken = new Date() > expiresDate;
    }

    // Necesita verificación si: no está verificado O tiene token expirado
    const needsVerification = !userData.isVerified || (userData.verificationToken && hasExpiredToken);

    if (needsVerification) {
      // Generar nuevo token de verificación si no existe o está expirado
      const verificationToken = generateVerificationToken();
      const tokenExpiryMinutes = parseInt(process.env.TOKEN_EXPIRY_MINUTES || '24');
      const verificationTokenExpires = new Date(Date.now() + tokenExpiryMinutes * 60 * 1000);
      const verificationTokenHashed = hashToken(verificationToken);

      // Actualizar usuario con nuevo token
      await db.collection('users').doc(userId).update({
        verificationToken: verificationTokenHashed,
        verificationTokenExpires,
        updatedAt: new Date()
      });

      // Enviar email de verificación SIEMPRE que sea necesario
      try {
        await sendVerificationEmail(email, userData.name, verificationToken);
        console.log(`Email de verificación enviado durante login a ${email}`);
      } catch (emailError) {
        console.error(`Error enviando email a ${email}:`, emailError);
        // Continuar de todos modos - el usuario puede reenviar
      }

      res.status(403).json({
        error: 'Email not verified. Verification email has been sent to your email address.',
        errorCode: 'EMAIL_NOT_VERIFIED',
        emailSent: true,
        user: {
          id: userId,
          email: userData.email,
          name: userData.name,
          isVerified: userData.isVerified
        }
      });
      return;
    }

    // Si el usuario está verificado, generar sessionToken único
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const token = generateToken(userId, sessionToken);

    // Guardar sessionToken en la BD
    await db.collection('users').doc(userId).update({
      sessionToken,
      updatedAt: new Date()
    });

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: userId,
        email: userData.email,
        name: userData.name,
        isVerified: true
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
};

export const getProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const userDoc = await db.collection('users').doc(req.userId).get();

    if (!userDoc.exists) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const userData = userDoc.data() as User;

    res.json({
      user: {
        id: userDoc.id,
        email: userData.email,
        name: userData.name,
        accessToken: userData.accessToken,
        createdAt: userData.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get profile' });
  }
};

export const updateProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { name, email } = req.body;

    const userDoc = await db.collection('users').doc(req.userId).get();

    if (!userDoc.exists) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const updateData: Partial<User> = {
      updatedAt: new Date()
    };

    if (name) updateData.name = name;
    if (email) updateData.email = email;

    await db.collection('users').doc(req.userId).update(updateData);

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: req.userId,
        ...updateData
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update profile' });
  }
};

export const deleteUser = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    // Eliminar usuario (las tareas permanecen para posible recuperación)
    await db.collection('users').doc(req.userId).delete();

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete user' });
  }
};

export const loginWithAccessToken = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { email, accessToken } = req.body;

    if (!email || !accessToken) {
      res.status(400).json({ error: 'Email and access token are required' });
      return;
    }

    // Buscar usuario por email y access token
    const userSnapshot = await db.collection('users')
      .where('email', '==', email)
      .where('accessToken', '==', accessToken)
      .limit(1).get();

    if (userSnapshot.empty) {
      res.status(401).json({ error: 'Invalid email or access token' });
      return;
    }

    const userData = userSnapshot.docs[0].data() as User;
    const userId = userSnapshot.docs[0].id;

    // Generar sessionToken único
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const token = generateToken(userId, sessionToken);

    // Guardar sessionToken en la BD
    await db.collection('users').doc(userId).update({
      sessionToken,
      updatedAt: new Date()
    });

    res.json({
      message: 'Login with access token successful',
      token,
      user: {
        id: userId,
        email: userData.email,
        name: userData.name
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Login failed' });
  }
};

export const logout = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    // Limpiar sessionToken para invalidar la sesión (no se pedirá nueva verificación)
    await db.collection('users').doc(req.userId).update({
      sessionToken: undefined,
      updatedAt: new Date()
    });

    res.json({ message: 'Logout successful. Session has been terminated.' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Logout failed' });
  }
};

export const verifyAccessCode = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { email, accessCode } = req.body;

    if (!email || !accessCode) {
      res.status(400).json({ error: 'Email and access code are required' });
      return;
    }

    // Buscar usuario por email
    const userSnapshot = await db.collection('users').where('email', '==', email).limit(1).get();

    if (userSnapshot.empty) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const userData = userSnapshot.docs[0].data() as User;
    const userId = userSnapshot.docs[0].id;

    // Verificar que el código sea válido (comparar con hash)
    const accessCodeHashed = hashToken(accessCode);
    if (userData.verificationToken !== accessCodeHashed) {
      res.status(401).json({ error: 'Invalid access code' });
      return;
    }

    // Verificar que el código no haya expirado (aceptar Firestore Timestamp)
    if (userData.verificationTokenExpires) {
      const expiresRaw: any = userData.verificationTokenExpires;
      const expiresDate = typeof expiresRaw.toDate === 'function' ? expiresRaw.toDate() : new Date(expiresRaw);
      if (new Date() > expiresDate) {
        res.status(401).json({
          error: 'Access code has expired',
          errorCode: 'CODE_EXPIRED',
          message: 'Please request a new access code'
        });
        return;
      }
    }
    

    // Marcar usuario como verificado y limpiar código
    await db.collection('users').doc(userId).update({
      isVerified: true,
      verificationToken: undefined,
      verificationTokenExpires: undefined,
      updatedAt: new Date()
    });

    // Generar sessionToken único y token JWT
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const jwtToken = generateToken(userId, sessionToken);

    // Guardar sessionToken en la BD
    await db.collection('users').doc(userId).update({
      sessionToken,
      updatedAt: new Date()
    });

    res.json({
      message: 'Access granted successfully',
      token: jwtToken,
      user: {
        id: userId,
        email: userData.email,
        name: userData.name,
        isVerified: true
      }
    });
  } catch (error) {
    console.error('Verify access code error:', error);
    res.status(500).json({ error: 'Access verification failed' });
  }
};

export const resendVerificationToken = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({ error: 'Email is required' });
      return;
    }

    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ error: 'Invalid email format' });
      return;
    }

    // Buscar usuario por email
    const userSnapshot = await db.collection('users').where('email', '==', email).limit(1).get();

    if (userSnapshot.empty) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const userData = userSnapshot.docs[0].data() as User;
    const userId = userSnapshot.docs[0].id;

    // Verificar si el usuario ya está verificado
    if (userData.isVerified) {
      res.status(400).json({ error: 'Email is already verified' });
      return;
    }

    // Generar nuevo token de verificación
    const verificationToken = generateVerificationToken();
    const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 1000);
    const verificationTokenHashed = hashToken(verificationToken);

    // Actualizar usuario con nuevo token
    await db.collection('users').doc(userId).update({
      verificationToken: verificationTokenHashed,
      verificationTokenExpires,
      updatedAt: new Date()
    });

    // Enviar email de verificación
    try {
      await sendVerificationEmail(email, userData.name, verificationToken);
      console.log(`Email de reenvío de verificación enviado a ${email}`);
    } catch (emailError) {
      console.error(`Error enviando email a ${email}:`, emailError);
      // Log el error pero no falles el reenvío - el usuario puede intentar más tarde
    }

    res.json({
      message: 'Verification token sent. Please check your email.',
      user: {
        id: userId,
        email: userData.email,
        name: userData.name,
        isVerified: false
      }
    });
  } catch (error) {
    console.error('Resend verification token error:', error);
    res.status(500).json({ error: 'Failed to resend verification token' });
  }
};


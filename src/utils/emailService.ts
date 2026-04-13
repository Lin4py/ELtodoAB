import sgMail from '@sendgrid/mail';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

// Obtener configuración desde process.env o desde Firebase functions.config()
let SENDGRID_KEY: string | undefined = process.env.SENDGRID_API_KEY;
let FROM_EMAIL: string | undefined = process.env.FROM_EMAIL;
let FRONTEND_URL: string | undefined = process.env.FRONTEND_URL;
let BACKEND_URL: string | undefined = process.env.BACKEND_URL;
let TOKEN_EXPIRY_MINUTES: string | undefined = process.env.TOKEN_EXPIRY_MINUTES;

try {
  // require dinámico para no romper entornos que no tengan firebase-functions
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const functions = require('firebase-functions');
  const cfg = functions.config && functions.config();
  if (cfg) {
    if (cfg.sendgrid && cfg.sendgrid.key) SENDGRID_KEY = SENDGRID_KEY || cfg.sendgrid.key;
    if (cfg.sendgrid && cfg.sendgrid.from) FROM_EMAIL = FROM_EMAIL || cfg.sendgrid.from;
    if (cfg.app && cfg.app.frontend_url) FRONTEND_URL = FRONTEND_URL || cfg.app.frontend_url;
    if (cfg.app && cfg.app.backend_url) BACKEND_URL = BACKEND_URL || cfg.app.backend_url;
    if (cfg.app && cfg.app.token_expiry_minutes) TOKEN_EXPIRY_MINUTES = TOKEN_EXPIRY_MINUTES || cfg.app.token_expiry_minutes;
  }
} catch (e) {
  // no-op: no estamos en Firebase Functions
}

if (!SENDGRID_KEY) {
  console.warn('Warning: SENDGRID_API_KEY not set. Email sending will fail until configured.');
}

sgMail.setApiKey(SENDGRID_KEY || '');

/**
 * Envía email de verificación usando SendGrid
 */
export const sendVerificationEmail = async (
  email: string,
  name: string,
  verificationToken: string,
  verificationLink?: string
): Promise<void> => {
  try {
    // Si no se proporciona un link, construir uno (ajustar según tu frontend)
    // El link apunta al backend para completar la verificación directamente desde el email
    // y luego redirige al frontend
    const backend = BACKEND_URL || process.env.BACKEND_URL || 'https://us-central1-el-todo-ab.cloudfunctions.net/api';
    const link = verificationLink || `${backend.replace(/\/$/, '')}/users/verify-email?token=${verificationToken}&email=${encodeURIComponent(email)}`;

    const msg = {
      to: email,
      from: {
        email: FROM_EMAIL || process.env.FROM_EMAIL || 'noreply@eltodoab.com',
        name: 'ElTodoAB'
      },
      subject: '🔐 Verifica tu email para acceder',
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="UTF-8">
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background-color: #4CAF50; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
              .content { background-color: #f9f9f9; padding: 20px; border: 1px solid #ddd; border-radius: 0 0 5px 5px; }
              .button { display: inline-block; background-color: #4CAF50; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
              .token-box { background-color: #f0f0f0; padding: 15px; border-left: 4px solid #4CAF50; margin: 20px 0; font-family: monospace; word-break: break-all; }
              .footer { text-align: center; color: #999; font-size: 12px; margin-top: 20px; }
              .expiry-warning { background-color: #fff3cd; border: 1px solid #ffc107; color: #856404; padding: 10px; border-radius: 3px; margin: 15px 0; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h2>¡Accede a ElTodoAB!</h2>
              </div>
              <div class="content">
                <p>Hola <strong>${name}</strong>,</p>

                <p>Para acceder a tu cuenta en ElTodoAB, verifica tu dirección de email.</p>

                <p style="text-align: center;">
                  <a href="${link}" class="button">Verificar y acceder</a>
                </p>

                <p>O copia y pega el siguiente código en la aplicación:</p>
                <div class="token-box">${verificationToken}</div>

                <div class="expiry-warning">
                  <strong>⏰ Importante:</strong> Este código expira en <strong>${TOKEN_EXPIRY_MINUTES || 24} minutos</strong>. Si no lo usas antes, deberás solicitar uno nuevo.
                </div>

                <p style="color: #666; font-size: 14px;">Si no solicitaste acceder a ElTodoAB, ignora este email.</p>
              </div>
              <div class="footer">
                <p>© 2026 ElTodoAB. Todos los derechos reservados.</p>
              </div>
            </div>
          </body>
        </html>
      `
    };

    await sgMail.send(msg);
    console.log(`Email de verificación enviado a ${email} via SendGrid`);
  } catch (error) {
    console.error(`Error enviando email de verificación a ${email}:`, error);
    throw error;
  }
};

/**
 * Envía email cuando el token de verificación expira
 */
export const sendTokenExpiredEmail = async (
  email: string,
  name: string
): Promise<void> => {
  try {
    const msg = {
      to: email,
      from: {
        email: FROM_EMAIL || process.env.FROM_EMAIL || 'noreply@eltodoab.com',
        name: 'ElTodoAB'
      },
      subject: '🔄 Tu código de acceso ha expirado',
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="UTF-8">
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background-color: #ff9800; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
              .content { background-color: #f9f9f9; padding: 20px; border: 1px solid #ddd; border-radius: 0 0 5px 5px; }
              .button { display: inline-block; background-color: #2196F3; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
              .footer { text-align: center; color: #999; font-size: 12px; margin-top: 20px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h2>Código de acceso expirado</h2>
              </div>
              <div class="content">
                <p>Hola <strong>${name}</strong>,</p>

                <p>El código de acceso para ElTodoAB ha expirado (después de 24 horas).</p>

                <p>No te preocupes, puedes solicitar un nuevo código desde la aplicación. Los pasos son simples:</p>
                <ol>
                  <li>Accede a la pantalla de login</li>
                  <li>Haz clic en "Enviar código de acceso"</li>
                  <li>Recibirás un nuevo código válido por 24 horas más</li>
                </ol>

                <p style="text-align: center;">
                  <a href="${FRONTEND_URL || process.env.FRONTEND_URL || 'http://localhost:4200'}/login" class="button">Ir a Login</a>
                </p>

                <p style="color: #666; font-size: 14px;">Si tienes dudas, contacta con nuestro equipo de soporte.</p>
              </div>
              <div class="footer">
                <p>© 2026 ElTodoAB. Todos los derechos reservados.</p>
              </div>
            </div>
          </body>
        </html>
      `
    };

    await sgMail.send(msg);
    console.log(`Email de token expirado enviado a ${email}`);
  } catch (error) {
    console.error(`Error enviando email de token expirado a ${email}:`, error);
    throw error;
  }
};

/**
 * Prueba la configuración de email enviando un email de prueba
 */
export const sendTestEmail = async (testEmail: string): Promise<void> => {
  try {
    const msg = {
      to: testEmail,
      from: {
        email: FROM_EMAIL || process.env.FROM_EMAIL || 'noreply@eltodoab.com',
        name: 'ElTodoAB'
      },
      subject: '✅ Email de prueba - Configuración exitosa',
      html: `
        <h2>¡Configuración de email exitosa!</h2>
        <p>Este es un email de prueba para verificar que SendGrid funciona correctamente.</p>
        <p>Si recibiste este email, todo está configurado correctamente.</p>
      `
    };

    await sgMail.send(msg);
    console.log('Email de prueba enviado via SendGrid');
  } catch (error) {
    console.error('Error enviando email de prueba:', error);
    throw error;
  }
};

export default {
  sendVerificationEmail,
  sendTokenExpiredEmail,
  sendTestEmail
};

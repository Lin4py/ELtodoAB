#!/usr/bin/env node

/**
 * Script para generar Google Refresh Token para usar con Gmail OAuth2
 * 
 * PASOS:
 * 1. Crear proyecto en Google Cloud Console
 * 2. Habilitar Gmail API
 * 3. Crear credenciales OAuth2 (aplicación web)
 * 4. Obtener Client ID y Client Secret
 * 5. Ejecutar este script y seguir las instrucciones
 * 
 * O ALTERNATIVA (más fácil):
 * Usar Google OAuth2 Playground: https://developers.google.com/oauthplayground
 * - Configurar con tu Client ID/Secret
 * - Autorizar Gmail API
 * - Generar refresh token directamente
 */

const { google } = require('googleapis');
const readline = require('readline');

// CAMBIA ESTOS VALORES CON TUS CREDENCIALES
const CLIENT_ID = 'YOUR_CLIENT_ID.apps.googleusercontent.com';
const CLIENT_SECRET = 'YOUR_CLIENT_SECRET';
const REDIRECT_URL = 'http://localhost:3000/auth/google/callback';

const oauth2Client = new google.auth.OAuth2(
  CLIENT_ID,
  CLIENT_SECRET,
  REDIRECT_URL
);

// Generar URL de autenticación
const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: ['https://www.googleapis.com/auth/gmail.send']
});

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('\n🔐 Google Refresh Token Generator para ElTodoAB\n');
console.log('1. Abre este URL en tu navegador:');
console.log(`   ${authUrl}\n`);
console.log('2. Autoriza la aplicación');
console.log('3. Copiarás a una URL, extrae el código "code" del parámetro');
console.log('4. Pega el código aquí:\n');

rl.question('Pega el código aquí: ', async (code) => {
  try {
    const { tokens } = await oauth2Client.getToken(code);
    
    console.log('\n✅ ¡Tokens generados exitosamente!\n');
    console.log('Guarda estos valores en tu archivo .env:\n');
    console.log(`GOOGLE_CLIENT_ID=${CLIENT_ID}`);
    console.log(`GOOGLE_CLIENT_SECRET=${CLIENT_SECRET}`);
    console.log(`GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}`);
    console.log(`GOOGLE_REDIRECT_URL=${REDIRECT_URL}`);
    console.log('\n💡 Nota: El access_token expira en 1 hora, pero el refresh_token es válido indefinidamente');
    console.log('El sistema automáticamente renovará el access_token cuando sea necesario.\n');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    rl.close();
  }
});

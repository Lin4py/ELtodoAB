# 📧 Guía de Configuración: Envío de emails con SendGrid (reemplaza Gmail OAuth2)

Esta guía explica cómo configurar SendGrid (Single Sender) para enviar correos de verificación y códigos de acceso, cómo ajustar variables en tu `.env` y en Firebase, y cómo probar el flujo de registro/verificación en producción.

---

## ✅ Resumen rápido

- Usamos SendGrid para envío fiable de correos.
- Tokens de verificación generados con `crypto.randomBytes(32)` y almacenados hasheados (SHA-256).
- Token por defecto expira en `TOKEN_EXPIRY_HOURS` (24 horas por defecto).
- Los correos incluyen un enlace que llama al endpoint del backend para verificar (no dependen de `localhost`).

---

## 🚀 Pasos de configuración (SendGrid Single Sender)

1. Registra una cuenta en https://sendgrid.com
2. En el Dashboard → **Settings** → **API Keys** → **Create API Key** → copia la clave (empieza con `SG.`).
3. En **Settings** → **Sender Authentication** → **Single Sender Verification** → verifca una dirección (p. ej. `noreply@tucorreo.com`). Esto NO requiere DNS.
4. (Opcional) Para mejor entregabilidad, configura Domain Authentication (necesita DNS).

---

## 📄 Variables de entorno (`.env`)

Agrega las siguientes variables a tu archivo `.env` (local) y asegúrate de no subirlo al repo:

```env
SENDGRID_API_KEY=SG.tu_api_key_aqui
FROM_EMAIL=noreply@tudominio.com
TOKEN_EXPIRY_HOURS=24
FRONTEND_URL=https://el-todo-ab.web.app
# Opcional (si quieres que el link del email apunte al backend para verificar directamente)
BACKEND_URL=https://us-central1-el-todo-ab.cloudfunctions.net/api
```

---

## ☁️ Variables en Firebase (producción)

Recomendado: no usar `.env` en producción. Fija las variables con `functions:config` (temporal) o migra a Secret Manager/params.

Comando para `functions.config` (temporal):
```bash
firebase functions:config:set sendgrid.key="SG.TU_API_KEY" sendgrid.from="noreply@tudominio.com" app.token_expiry_hours="24" app.frontend_url="https://el-todo-ab.web.app" app.backend_url="https://us-central1-el-todo-ab.cloudfunctions.net/api" --project YOUR_PROJECT_ID
```

Luego despliega:
```bash
npm run build
firebase deploy --only functions --project YOUR_PROJECT_ID
```

Nota: `functions.config()` está en desuso y se recomienda migrar a `params` o Secret Manager antes de marzo de 2027.

---

## 🧪 Probar el flujo

1) Probar envío de email directamente (script incluido):

```bash
# Sin compilar (usa ts-node):
npx ts-node src/scripts/send_test_email.ts tu@correo.com

# O compila y ejecuta la versión en dist:
npm run build
node dist/scripts/send_test_email.js tu@correo.com
```

2) Registrar usuario (backend en producción):

```bash
curl -X POST https://us-central1-el-todo-ab.cloudfunctions.net/api/users/register \
  -H "Content-Type: application/json" \
  -d '{"email":"usuario@ejemplo.com","name":"Prueba"}'
```

3) Abrir el email y hacer click en "Verificar y acceder". El enlace ahora apunta al endpoint del backend, que verificará el token y redirigirá al frontend `https://el-todo-ab.web.app/login?verified=true&email=...`.

4) Si prefieres, puedes copiar el token del email y verificar manualmente con:

```bash
curl -X POST https://us-central1-el-todo-ab.cloudfunctions.net/api/users/verify-email \
  -H "Content-Type: application/json" \
  -d '{"email":"usuario@ejemplo.com","verificationToken":"<TOKEN>"}'
```

---

## 🛠️ Notas para el frontend

- Asegúrate de que la app cliente use la URL de producción del API en lugar de `localhost`. Define una variable `API_BASE_URL` en el frontend de producción:
  - `https://us-central1-el-todo-ab.cloudfunctions.net/api`
- Cuando el usuario hace click en el enlace del email, la verificación se ejecuta en el backend y luego el backend redirige al frontend.
- Si tu frontend todavía muestra `localhost` en la URL tras la verificación, actualiza `app.frontend_url` en `functions.config()` (o `FRONTEND_URL` en `.env`) y vuelve a desplegar.

---

## ❌ Solución de problemas comunes

- Correo llega a spam: revisar `FROM_EMAIL` verificado en SendGrid, revisar dominio y contenido; considera configurar Domain Authentication (DKIM/SPF).
- `401 Unauthorized` o `API key invalid`: verifica que `SENDGRID_API_KEY` esté correcto y cargado en producción (usar `functions.config` o Secret Manager).
- `403 Mail Send error`: `FROM_EMAIL` no verificado en SendGrid.
- En producción, si ves `Route not found` al seguir el enlace, revisa que el link contenga `/users/verify-email` y que `BACKEND_URL` o `app.backend_url` esté bien configurado.

Logs útiles:
```bash
firebase functions:log --only api --project YOUR_PROJECT_ID
```

---

## 🔒 Migración recomendada (antes de marzo 2027)

`functions.config()` está siendo deprecado. Para producción, planifica migrar a:
- Firebase `params` (interactive migration: `firebase functions:config:export`) o
- Google Secret Manager + cargar secretos en runtime.

---

Si quieres, actualizo tu `README.md` y `EMAIL_SETUP_GUIDE.md` con instrucciones paso a paso específicas para tu proyecto (por ejemplo, cómo establecer `API_BASE_URL` en el frontend). ¿Lo hago ahora? 

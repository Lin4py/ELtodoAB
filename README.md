# ELtodoAB - Backend API para Gestión de Tareas

Backend construido con **TypeScript**, **Express.js** y **Firebase Cloud Functions** para gestionar usuarios y tareas desde una API REST segura y escalable.

## Visión general

Este proyecto expone un backend de tareas que soporta:

- Registro y autenticación de usuarios.
- Verificación de email y login con token de acceso.
- CRUD completo de tareas.
- Actualización específica de estado y prioridad.
- Filtrado de tareas por estado.
- Autorización por JWT.
- Almacenamiento en **Firestore**.

## Tech stack

- Node.js + TypeScript
- Express.js
- Firebase Admin SDK
- Firebase Cloud Functions
- Firestore
- JWT para autenticación

## Estructura del proyecto

```
src/
├── config/
│   └── firebase.ts          # Configura Firebase Admin
├── controllers/
│   ├── userController.ts    # Lógica de usuarios
│   └── taskController.ts    # Lógica de tareas
├── middleware/
│   └── auth.ts              # Verificación de JWT
├── models/
│   └── types.ts             # Interfaces TypeScript
├── routes/
│   ├── userRoutes.ts        # Rutas de usuarios
│   └── taskRoutes.ts        # Rutas de tareas
├── scripts/
│   ├── cleanupEmptyTaskIds.ts   # Limpia docs con id vacío en Firestore
│   └── validateTaskResponses.ts # Valida IDs en respuestas del endpoint tasks
├── utils/
│   ├── jwt.ts               # Generación y verificación de tokens JWT
│   └── password.ts          # Hashing de contraseñas (opcional)
├── app.ts                   # Configuración de Express
├── index.ts                 # Entry point local de desarrollo
└── functions.ts             # Entry point exportado a Firebase Cloud Functions
```

## Requisitos previos

- Node.js 18 o superior
- npm
- Firebase CLI instalado
- Proyecto de Firebase configurado

## Instalación y configuración

1. Clonar el proyecto:

```powershell
cd C:\Users\IyD\Documents\Lno\tnt\ATCH\ELtodoAB
```

2. Instalar dependencias:

```powershell
npm install
```

3. Crear archivo `.env` en la raíz:

```powershell
copy .env.example .env
```

4. Configurar variables de entorno en `.env`:

```env
JWT_SECRET=tu_secreto_jwt_muy_seguro_aqui
FIREBASE_PROJECT_ID=tu-proyecto-firebase
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----\\n"
FIREBASE_CLIENT_EMAIL=tu_client_email@appspot.gserviceaccount.com
NODE_ENV=development
PORT=3000
```

> Si usas credenciales JSON de Firebase, asegúrate de exportarlas con:
>
```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\ruta\a\tu\service-account.json"
```

## Ejecución en desarrollo

```powershell
npm run dev
```

## Configuración de Email (Verificación en cada acceso)

### Seguridad: Verificación en cada login

El sistema implementa **verificación de email en cada acceso** para máxima seguridad:

- ✅ **Registro**: Solo crea usuario (sin email inicial)
- ✅ **Login**: Envía código de acceso por email (24h válido)
- ✅ **Verificación**: Valida código y otorga sesión JWT
- ✅ **Logout**: Invalida sesión y requiere nueva verificación
- ✅ **Próximo login**: Repite proceso completo

**Beneficio**: Nadie puede acceder sin verificar email en cada sesión.

### Configuración SendGrid (Más simple que Gmail OAuth2)

**SendGrid es la opción más fácil y segura:**

- ✅ **API Key simple** (no OAuth2 complicado)
- ✅ **Gratuito**: 100 emails/día
- ✅ **Configuración en 2 minutos**
- ✅ **No requiere Google Cloud Console**

### Setup SendGrid (2 minutos)

1. **Crear cuenta gratuita**: https://signup.sendgrid.com/

2. **Verificar email** (SendGrid envía confirmación)

3. **Crear API Key**:
   ```
   Dashboard → Settings → API Keys → Create API Key
   Nombre: ElTodoAB
   Permisos: Full Access (o solo Mail Send)
   ```

4. **Copiar API Key** (empieza con `SG.`)

5. **Actualizar `.env`**:
   ```env
   SENDGRID_API_KEY=SG.tu_api_key_aqui
   FROM_EMAIL=noreply@eltodoab.com
   FRONTEND_URL=http://localhost:4200
   ```

### Flujo de Autenticación Seguro

**1. Registro de usuario:**
```
POST /users/register
├─ email + name
├─ Crear usuario (isVerified: false)
├─ Sin enviar email inicial
└─ Usuario puede hacer login
```

**2. Solicitar acceso (Login):**
```
POST /users/login
├─ Solo email
├─ Generar código acceso (crypto.randomBytes)
├─ Hash código → Firestore + expiración 24h
├─ Enviar código por email
└─ Usuario recibe código en email
```

**3. Verificar código de acceso:**
```
POST /users/verify-access
├─ email + código del email
├─ Validar hash vs BD
├─ Validar expiración (24h)
├─ Si válido → JWT session + isVerified: true
└─ Usuario accede a la app
```

**4. Cerrar sesión:**
```
POST /users/logout (con JWT)
├─ Invalidar tokens
├─ isVerified: false
├─ Limpiar verificationToken
└─ Próximo login requiere nuevo código
```

### Respuestas de API

**Login (envía código):**
```json
{
  "message": "Access code sent to your email. Please check your inbox.",
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "name": "User Name"
  }
}
```

**Verificar código:**
```json
{
  "message": "Access granted successfully",
  "token": "jwt_session_token",
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "name": "User Name",
    "isVerified": true
  }
}
```

**Código expirado:**
```json
{
  "error": "Access code has expired",
  "errorCode": "CODE_EXPIRED",
  "message": "Please request a new access code"
}
```

### Testear el flujo

```powershell
# 1. Registrar usuario
POST http://localhost:3000/users/register
{
  "email": "test@example.com",
  "name": "Test User"
}
# ✅ Usuario creado

# 2. Solicitar código de acceso
POST http://localhost:3000/users/login
{
  "email": "test@example.com"
}
# ✅ Código enviado por email

# 3. Verificar código (del email)
POST http://localhost:3000/users/verify-access
{
  "email": "test@example.com",
  "accessCode": "codigo_del_email"
}
# ✅ JWT token + acceso concedido

# 4. Cerrar sesión
POST http://localhost:3000/users/logout
Authorization: Bearer jwt_token
# ✅ Sesión invalidada
```

### Seguridad: ¿Por qué es seguro?

| Riesgo | Solución |
|--------|----------|
| **Acceso sin verificación** | Verificación requerida en cada login |
| **Código eterno** | Expira en 24 horas, validado |
| **Código fácil de adivinar** | 64 caracteres hexadecimales |
| **Sesión infinita** | Logout invalida tokens |
| **Acceso no autorizado** | Código único por sesión |

### Alternativas si SendGrid no funciona

Si SendGrid no es opción:

1. **Resend** (https://resend.com) - Similar a SendGrid
2. **Mailgun** (https://mailgun.com) - Más emails gratuitos
3. **Sistema de códigos SMS** - Más caro pero sin email
4. **Códigos QR** - Para acceso desde app móvil

**SendGrid es la mejor opción**: Simple, confiable, gratuito para desarrollo.

Luego abrir:

- Local: `http://localhost:3000`
- Si está detrás de Cloud Functions: `https://us-central1-el-todo-ab.cloudfunctions.net/api`

## Build y despliegue

Compilar:

```powershell
npm run build
```

Desplegar en Firebase Functions:

```powershell
npm run deploy
```

## Scripts disponibles

- `npm run dev` - Ejecutar en modo desarrollo
- `npm run build` - Compilar TypeScript y preparar `dist/`
- `npm run deploy` - Compilar y desplegar funciones
- `npm run cleanup:tasks` - Eliminar campos `id: ""` de documentos `tasks` en Firestore
- `npm run validate:tasks` - Validar que el endpoint `GET /tasks` devuelve IDs válidos

## Arquitectura y flujo

1. `src/app.ts` monta express, middleware y rutas.
2. `src/routes/` define endpoints públicos y protegidos.
3. `src/middleware/auth.ts` valida JWT y agrega `req.userId`.
4. `src/controllers/` contiene la lógica de negocio.
5. `src/config/firebase.ts` inicializa Firebase Admin y Firestore.
6. `src/functions.ts` exporta la función `api` para Firebase.

## Endpoints de la API

### Prefijos

- Local: `http://localhost:3000`
- Producción Cloud Functions: `https://us-central1-el-todo-ab.cloudfunctions.net/api`

### Encabezados comunes

```http
Authorization: Bearer <token>
Content-Type: application/json
```

## Usuarios / Autenticación

### Registrar usuario

`POST /users/register`

Crea un nuevo usuario sin verificación inicial. El usuario podrá hacer login después.

Request:

```json
{
  "email": "usuario@ejemplo.com",
  "name": "Nombre Ejemplo"
}
```

Response (201):

```json
{
  "message": "User registered successfully. You can now login with email verification.",
  "accessToken": "<access_token_unico>",
  "user": {
    "id": "<userId>",
    "email": "usuario@ejemplo.com",
    "name": "Nombre Ejemplo",
    "isVerified": false
  }
}
```

### Solicitar código de acceso (Login)

`POST /users/login`

Envía un código de acceso único por email. Válido por 24 horas.

Request:

```json
{
  "email": "usuario@ejemplo.com"
}
```

Response (200):

```json
{
  "message": "Access code sent to your email. Please check your inbox.",
  "user": {
    "id": "<userId>",
    "email": "usuario@ejemplo.com",
    "name": "Nombre Ejemplo"
  }
}
```

### Verificar código de acceso

`POST /users/verify-access`

Valida el código recibido por email y otorga acceso a la aplicación.

Request:

```json
{
  "email": "usuario@ejemplo.com",
  "accessCode": "codigo_recibido_por_email"
}
```

Response (200):

```json
{
  "message": "Access granted successfully",
  "token": "<jwt_session_token>",
  "user": {
    "id": "<userId>",
    "email": "usuario@ejemplo.com",
    "name": "Nombre Ejemplo",
    "isVerified": true
  }
}
```

### Re-enviar código de acceso

`POST /users/resend-verification`

Si el código expiró o no llegó, solicita uno nuevo.

Request:

```json
{
  "email": "usuario@ejemplo.com"
}
```

Response (200):

```json
{
  "message": "Verification token sent. Please check your email.",
  "user": {
    "id": "<userId>",
    "email": "usuario@ejemplo.com",
    "name": "Nombre Ejemplo",
    "isVerified": false
  }
}
```
{
  "message": "Email verified successfully. You can now login.",
  "user": {
    "id": "<userId>",
    "email": "usuario@ejemplo.com",
    "name": "Nombre Ejemplo",
    "isVerified": true
  }
}
```

### Reenviar token de verificación

`POST /users/resend-verification`

Request:

```json
{
  "email": "usuario@ejemplo.com"
}
```

Response (200):

```json
{
  "message": "Verification token sent. Please check your email.",
  "verificationToken": "<nuevo_token>",
  "user": {
    "id": "<userId>",
    "email": "usuario@ejemplo.com",
    "name": "Nombre Ejemplo",
    "isVerified": false
  }
}
```

### Login con email

`POST /users/login`

Request:

```json
{
  "email": "usuario@ejemplo.com"
}
```

Response (200):

```json
{
  "message": "Login successful",
  "token": "<jwt_token>",
  "user": {
    "id": "<userId>",
    "email": "usuario@ejemplo.com",
    "name": "Nombre Ejemplo"
  }
}
```

### Login con access token

`POST /users/login/access-token`

Request:

```json
{
  "email": "usuario@ejemplo.com",
  "accessToken": "<access_token_unico>"
}
```

Response (200):

```json
{
  "message": "Login with access token successful",
  "token": "<jwt_token>",
  "user": {
    "id": "<userId>",
    "email": "usuario@ejemplo.com",
    "name": "Nombre Ejemplo"
  }
}
```

### Obtener perfil

`GET /users/profile`

Response (200):

```json
{
  "user": {
    "id": "<userId>",
    "email": "usuario@ejemplo.com",
    "name": "Nombre Ejemplo",
    "accessToken": "<access_token_unico>",
    "createdAt": "2026-04-11T20:51:23.000Z"
  }
}
```

### Actualizar perfil

`PUT /users/profile`

Request:

```json
{
  "name": "Nombre Actualizado",
  "email": "nuevo@ejemplo.com"
}
```

Response (200):

```json
{
  "message": "Profile updated successfully",
  "user": {
    "id": "<userId>",
    "name": "Nombre Actualizado",
    "email": "nuevo@ejemplo.com",
    "updatedAt": "2026-04-11T21:00:00.000Z"
  }
}
```

### Logout

`POST /users/logout`

Response (200):

```json
{
  "message": "Logout successful"
}
```

### Eliminar usuario

`DELETE /users/account`

Response (200):

```json
{
  "message": "User deleted successfully"
}
```

## Gestión de tareas

### Crear tarea

`POST /tasks`

Request:

```json
{
  "title": "Ajuste de colores datatable",
  "description": "Se agregarán unos colores para diferenciar las tareas según su estado.",
  "priority": "ALTA",
  "status": "PENDIENTE",
  "dueDate": "2026-04-14T22:39:00.000Z"
}
```

Response (201):

```json
{
  "message": "Task created successfully",
  "task": {
    "id": "<taskId>",
    "userId": "<userId>",
    "title": "Ajuste de colores datatable",
    "description": "Se agregarán unos colores para diferenciar las tareas según su estado.",
    "status": "PENDIENTE",
    "priority": "ALTA",
    "dueDate": "2026-04-14T22:39:00.000Z",
    "createdAt": "2026-04-11T23:37:24.000Z",
    "updatedAt": "2026-04-11T23:37:24.000Z"
  }
}
```

### Listar todas las tareas

`GET /tasks`

Response (200):

```json
{
  "tasks": [
    {
      "id": "<taskId>",
      "userId": "<userId>",
      "title": "Ajuste de colores datatable",
      "description": "Se agregarán unos colores para diferenciar las tareas según su estado.",
      "status": "PENDIENTE",
      "priority": "ALTA",
      "dueDate": "2026-04-14T22:39:00.000Z",
      "createdAt": "2026-04-11T23:37:24.000Z",
      "updatedAt": "2026-04-11T23:37:24.000Z"
    }
  ]
}
```

### Filtrar tareas por estado

`GET /tasks/status?status=PENDIENTE`

Response (200):

```json
{
  "tasks": [ ... ]
}
```

### Obtener tarea por ID

`GET /tasks/:taskId`

Response (200):

```json
{
  "task": {
    "id": "<taskId>",
    "userId": "<userId>",
    "title": "Ajuste de colores datatable",
    "description": "Se agregarán unos colores para diferenciar las tareas según su estado.",
    "status": "PENDIENTE",
    "priority": "ALTA",
    "dueDate": "2026-04-14T22:39:00.000Z",
    "createdAt": "2026-04-11T23:37:24.000Z",
    "updatedAt": "2026-04-11T23:37:24.000Z"
  }
}
```

### Actualizar tarea completa

`PUT /tasks/:taskId`

Request:

```json
{
  "title": "Tarea actualizada",
  "description": "Nueva descripción",
  "status": "EN CURSO",
  "priority": "MEDIA",
  "dueDate": "2026-04-20T18:00:00.000Z"
}
```

Response (200):

```json
{
  "message": "Task updated successfully",
  "task": {
    "id": "<taskId>",
    "userId": "<userId>",
    "title": "Tarea actualizada",
    "description": "Nueva descripción",
    "status": "EN CURSO",
    "priority": "MEDIA",
    "dueDate": "2026-04-20T18:00:00.000Z",
    "createdAt": "2026-04-11T23:37:24.000Z",
    "updatedAt": "2026-04-12T00:00:00.000Z"
  }
}
```

### Actualizar solo estado y prioridad

`PATCH /tasks/:taskId/status-priority`

Request:

```json
{
  "status": "FINALIZADA",
  "priority": "BAJA"
}
```

Response (200):

```json
{
  "message": "Task status and priority updated successfully",
  "task": {
    "id": "<taskId>",
    "userId": "<userId>",
    "title": "Ajuste de colores datatable",
    "description": "Se agregarán unos colores para diferenciar las tareas según su estado.",
    "status": "FINALIZADA",
    "priority": "BAJA",
    "dueDate": "2026-04-14T22:39:00.000Z",
    "createdAt": "2026-04-11T23:37:24.000Z",
    "updatedAt": "2026-04-12T00:05:00.000Z"
  }
}
```

### Eliminar tarea

`DELETE /tasks/:taskId`

Response (200):

```json
{
  "message": "Task deleted successfully"
}
```

## Formato de tareas

Las tareas devueltas por la API incluyen:

- `id`: ID del documento Firestore
- `userId`: ID del usuario propietario
- `title`
- `description`
- `status`: `PENDIENTE`, `EN CURSO`, `FINALIZADA`, `CANCELADA`
- `priority`: `BAJA`, `MEDIA`, `ALTA`
- `dueDate`: ISO 8601
- `createdAt`: ISO 8601
- `updatedAt`: ISO 8601

> El campo `id` no se almacena como campo interno en Firestore. Es el ID del documento.

## Configuración de Email (Verificación de cuentas)

### Seguridad de Tokens

El sistema implementa verificación de email con **tokens criptográficamente seguros**:

- ✅ Tokens generados con `crypto.randomBytes()` (no `Math.random()`)
- ✅ Tokens almacenados hasheados en Firestore (SHA-256)
- ✅ Tokens con expiración de **24 horas**
- ✅ Validación obligatoria de expiración en `/verify-email`
- ✅ Re-solicitud de tokens si expiran

### Configuración OAuth2 + Gmail

Para seguridad máxima, usamos **Gmail OAuth2 con Nodemailer**:

**Ventajas:**
- ✅ No requiere contraseña en el código
- ✅ Credenciales almacenadas en `.env` (nunca en el repositorio)
- ✅ Tokens de acceso refresh automático
- ✅ Gratuito (ilimitado desde una cuenta Gmail)

### Setup de Google Cloud Console

1. **Crear Proyecto en Google Cloud Console** (https://console.cloud.google.com):
   ```
   Proyecto → Crear → Nombre: ElTodoAB
   ```

2. **Habilitar Gmail API**:
   ```
   APIs y servicios → Biblioteca → Buscar "Gmail API" → Habilitar
   ```

3. **Crear credenciales OAuth2**:
   ```
   APIs y servicios → Credenciales → + Crear credenciales → OAuth 2.0 ID de cliente
   Tipo: Aplicación web
   URIs autorizados: http://localhost:3000/auth/google/callback
   ```

4. **Generar Refresh Token** (opción A - Recomendada: usar Google OAuth2 Playground):
   - Ir a: https://developers.google.com/oauthplayground
   - Configurar con tu Client ID/Secret
   - Autorizar Gmail API
   - Generar token refresh
   - Copiar `refresh_token`

5. **Actualizar `.env`**:
   ```env
   GOOGLE_CLIENT_ID=tu_client_id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=tu_client_secret
   GOOGLE_REDIRECT_URL=http://localhost:3000/auth/google/callback
   GOOGLE_REFRESH_TOKEN=tu_refresh_token_aqui
   GMAIL_USER=tu_email@gmail.com
   FRONTEND_URL=http://localhost:4200
   ```

### Flujo de Verificación

**1. Registro de usuario:**
```
POST /users/register
├─ Generar token verificación (crypto.randomBytes)
├─ Hash del token → Firestore
├─ Email enviado con token
└─ Usuario recibe session JWT pero `isVerified: false`
```

**2. Verificación de email:**
```
POST /users/verify-email
├─ Validar token vs. hash en Firestore
├─ Validar expiración (24 horas)
├─ Si expirado → Error 401 (TOKEN_EXPIRED)
├─ Si válido → `isVerified: true`
└─ Usuario puede hacer login
```

**3. Token expirado:**
```
POST /users/resend-verification
├─ Validar que usuario no esté verificado
├─ Generar nuevo token (24h)
├─ Enviar nuevo email
└─ Usuario puede reintentar
```

### Respuestas de error

**Token inválido:**
```json
{
  "error": "Invalid verification token",
  "statusCode": 401
}
```

**Token expirado:**
```json
{
  "error": "Verification token has expired",
  "errorCode": "TOKEN_EXPIRED",
  "message": "Please request a new verification token",
  "statusCode": 401
}
```

### Seguridad: ¿Por qué es seguro?

| Aspecto | Problema | Solución |
|--------|---------|----------|
| **Token débil** | `Math.random()` es predecible | Usamos `crypto.randomBytes(32)` |
| **Token eterno** | Token sin expiración = acceso permanente | Expiración **24 horas** validada |
| **Token fácil de adivinar** | Tokens cortos o predecibles | Token hex de 64 caracteres |
| **Credenciales expuestas** | Contraseñas en código o `.env` | OAuth2 + tokens refresh automáticos |
| **Acceso no autorizado** | Cualquiera que conozca email puede verificar | Token único requerido, hasheado en BD |

### Testear envío de emails

Para verificar que todo funciona:

```powershell
# Registrar nuevo usuario (recibirá email)
$headers = @{ "Content-Type" = "application/json" }
$body = @{
    email = "test@example.com"
    name = "Test User"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/users/register" `
  -Method Post -Headers $headers -Body $body
```

Revisa tu email para el token de verificación.

## Notas de diseño

- Se usa JWT para autorizar las rutas protegidas.
- El middleware `authMiddleware` agrega `req.userId` después de validar el token.
- Solo el propietario puede leer/editar/borrar tareas.
- `tasks` y `users` están separados en colecciones de Firestore.
- El endpoint `PATCH /tasks/:taskId/status-priority` permite cambiar solo estado y prioridad.

## Limpieza de documentación

Este README centraliza toda la información del proyecto. Se eliminaron los archivos `.md` y `.txt` adicionales para mantener el repositorio limpio.

## Endpoint de health check

`GET /health`

Response:

```json
{
  "status": "OK",
  "message": "ELtodoAB backend is running"
}
```

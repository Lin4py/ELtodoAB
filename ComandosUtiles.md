##### COMANDOS PARA DESPLEGAR A PRODUCCIÓN
## Opción 1: COMPLETA (Recomendada)
Compila, construye y despliega todo de una vez:
npm run deploy
Equivalente a:
npm run build && firebase deploy --only functions
## Opción 2: PASO A PASO (Si necesitas más control)
Paso 1: Compilar TypeScript → JavaScript
npm run build
Paso 2: Desplegar solo las funciones
firebase deploy --only functions
## Opción 3: SIN COMPILAR (Solo si cambias configuración)
firebase deploy --only functions


##### FLUJO COMPLETO PARA TI:
### Si cambias archivos .ts o .js:
# Opción A - La más rápida (recomendada)
npm run deploy
# O Opción B - Paso a paso
npm run build
firebase deploy --only functions

### Si SOLO cambias variables de entorno:
# Configurar en Firebase
firebase functions:config:set app.nombre_variable="valor" --project el-todo-ab
# Desplegar para que tome efecto
firebase deploy --only functions

### Si cambias AMBOS (código + env):
# Configurar variables
firebase functions:config:set app.jwt_expiry_minutes="5" --project el-todo-ab
# Compilar y desplegar todo
npm run deploy


##### COMANDOS ÚTILES ADICIONALES:
Ver configuración actual en producción:
firebase functions:config:get

Ver logs en vivo:
firebase functions:log

Ver estado del deploy:
firebase deploy --only functions --verbose

Cancelar un deploy en progreso:
Ctrl + C
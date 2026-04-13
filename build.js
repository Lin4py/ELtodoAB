#!/usr/bin/env node

/**
 * Post-build script
 * Ejecuta después de compilar TypeScript
 * Prepara la carpeta dist para Cloud Functions
 */

const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, 'dist');
const srcPackageJson = path.join(__dirname, 'package.functions.json');
const distPackageJson = path.join(distDir, 'package.json');
const distPackageLock = path.join(distDir, 'package-lock.json');
const srcPackageLock = path.join(__dirname, 'package-lock.json');

console.log('🔨 Post-build: Preparando dist para Cloud Functions...\n');

try {
  // 1. Copiar package.functions.json como package.json
  if (fs.existsSync(srcPackageJson)) {
    const packageContent = fs.readFileSync(srcPackageJson, 'utf8');
    fs.writeFileSync(distPackageJson, packageContent);
    console.log('✅ package.json copiado a dist/');
  } else {
    console.error('❌ Error: package.functions.json no encontrado');
    process.exit(1);
  }

  // 2. Copiar package-lock.json
  if (fs.existsSync(srcPackageLock)) {
    const lockContent = fs.readFileSync(srcPackageLock, 'utf8');
    fs.writeFileSync(distPackageLock, lockContent);
    console.log('✅ package-lock.json copiado a dist/');
  } else {
    console.warn('⚠️  Advertencia: package-lock.json no encontrado');
  }

  // 3. Validar que functions.js existe
  const functionsJs = path.join(distDir, 'functions.js');
  if (!fs.existsSync(functionsJs)) {
    console.error('❌ Error: dist/functions.js no encontrado después de compilación');
    process.exit(1);
  }
  console.log('✅ dist/functions.js validado');

  // 4. Validar que app.js existe
  const appJs = path.join(distDir, 'app.js');
  if (!fs.existsSync(appJs)) {
    console.error('❌ Error: dist/app.js no encontrado después de compilación');
    process.exit(1);
  }
  console.log('✅ dist/app.js validado');

  console.log('\n✨ Build completado exitosamente para Cloud Functions\n');
} catch (error) {
  console.error('❌ Error durante post-build:', error.message);
  process.exit(1);
}

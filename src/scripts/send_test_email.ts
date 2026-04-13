import 'dotenv/config';
import emailService from '../utils/emailService';

const testEmail = process.argv[2] || process.env.TEST_EMAIL;

if (!testEmail) {
  console.error('Uso: npx ts-node src/scripts/send_test_email.ts <email>  o establecer TEST_EMAIL en .env');
  process.exit(1);
}

(async () => {
  try {
    await emailService.sendTestEmail(testEmail);
    console.log(`Email de prueba enviado a ${testEmail}`);
    process.exit(0);
  } catch (err) {
    console.error('Error enviando email de prueba:', err);
    process.exit(1);
  }
})();

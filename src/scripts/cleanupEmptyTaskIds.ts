import * as dotenv from 'dotenv';
import * as admin from 'firebase-admin';

dotenv.config();

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

async function main() {
  console.log('Starting cleanup of Firestore tasks with empty id field...');

  const tasksRef = db.collection('tasks');
  const snapshot = await tasksRef.where('id', '==', '').get();

  if (snapshot.empty) {
    console.log('No tasks found with id == "". Nada que limpiar.');
    return;
  }

  console.log(`Found ${snapshot.size} task(s) with id == "".`);

  let deletedCount = 0;
  for (const doc of snapshot.docs) {
    console.log(`Removing empty id from task document: ${doc.id}`);
    await doc.ref.update({ id: admin.firestore.FieldValue.delete() });
    deletedCount += 1;
  }

  console.log(`Cleanup complete. ${deletedCount} document(s) updated.`);
}

main().catch((error) => {
  console.error('Cleanup failed:', error);
  process.exit(1);
});
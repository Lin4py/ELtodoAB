import * as dotenv from 'dotenv';

dotenv.config();

const API_BASE_URL = process.env.API_BASE_URL;
const BEARER_TOKEN = process.env.BEARER_TOKEN;

if (!API_BASE_URL) {
  console.error('Missing API_BASE_URL environment variable.');
  process.exit(1);
}
if (!BEARER_TOKEN) {
  console.error('Missing BEARER_TOKEN environment variable.');
  process.exit(1);
}

async function main() {
  console.log(`Validating task responses from ${API_BASE_URL}`);

  const response = await fetch(`${API_BASE_URL}/tasks`, {
    headers: {
      Authorization: `Bearer ${BEARER_TOKEN}`
    }
  });

  if (!response.ok) {
    const body = await response.text();
    console.error('Failed to fetch tasks:', response.status, body);
    process.exit(1);
  }

  const body = await response.json() as any;
  const tasks = body?.tasks;

  if (!Array.isArray(tasks)) {
    console.error('Unexpected response format:', body);
    process.exit(1);
  }

  const invalidTasks = tasks.filter((task: any) => !task.id || typeof task.id !== 'string' || task.id.trim() === '');

  if (invalidTasks.length > 0) {
    console.error(`Found ${invalidTasks.length} task(s) with invalid id in response:`);
    invalidTasks.forEach((task: any, index: number) => {
      console.error(`${index + 1}. task title=${task.title || 'unknown'} taskId=${task.id}`);
    });
    process.exit(1);
  }

  console.log(`All ${tasks.length} task(s) returned valid IDs.`);
}

main().catch((error) => {
  console.error('Validation failed:', error);
  process.exit(1);
});
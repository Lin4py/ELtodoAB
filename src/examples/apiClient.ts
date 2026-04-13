// Ejemplo de cómo usar la API con fetch en el navegador o Node.js

const API_BASE_URL = 'https://us-central1-el-todo-ab.cloudfunctions.net/api';

// ============== USUARIOS ==============

async function registerUser(email: string, password: string, name: string) {
  const response = await fetch(`${API_BASE_URL}/users/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, name })
  });
  return response.json();
}

async function loginUser(email: string, password: string) {
  const response = await fetch(`${API_BASE_URL}/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  return response.json();
}

async function getProfile(token: string) {
  const response = await fetch(`${API_BASE_URL}/users/profile`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return response.json();
}

async function updateProfile(token: string, name?: string, email?: string) {
  const response = await fetch(`${API_BASE_URL}/users/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ name, email })
  });
  return response.json();
}

async function logout(token: string) {
  const response = await fetch(`${API_BASE_URL}/users/logout`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return response.json();
}

async function deleteUser(token: string) {
  const response = await fetch(`${API_BASE_URL}/users/account`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return response.json();
}

// ============== TAREAS ==============

async function createTask(
  token: string,
  userId: string,
  title: string,
  description?: string,
  status: 'EN CURSO' | 'PENDIENTE' | 'CANCELADA' | 'FINALIZADA' = 'PENDIENTE',
  priority: 'BAJA' | 'MEDIA' | 'ALTA' = 'MEDIA',
  dueDate?: string
) {
  const response = await fetch(`${API_BASE_URL}/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ userId, title, description, status, priority, dueDate })
  });
  return response.json();
}

async function getAllTasks(token: string) {
  const response = await fetch(`${API_BASE_URL}/tasks`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return response.json();
}

async function getTaskById(token: string, taskId: string) {
  const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return response.json();
}

async function getTasksByStatus(token: string, status: string) {
  const response = await fetch(`${API_BASE_URL}/tasks/status?status=${status}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return response.json();
}

async function updateTask(
  token: string,
  taskId: string,
  userId?: string,
  title?: string,
  description?: string,
  status?: string,
  priority?: 'BAJA' | 'MEDIA' | 'ALTA',
  dueDate?: string
) {
  const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ userId, title, description, status, priority, dueDate })
  });
  return response.json();
}

async function updateTaskStatusPriority(
  token: string,
  taskId: string,
  status?: 'EN CURSO' | 'PENDIENTE' | 'CANCELADA' | 'FINALIZADA',
  priority?: 'BAJA' | 'MEDIA' | 'ALTA'
) {
  const response = await fetch(`${API_BASE_URL}/tasks/${taskId}/status-priority`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ status, priority })
  });
  return response.json();
}

async function deleteTask(token: string, taskId: string) {
  const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return response.json();
}

async function main() {
  try {
    // 1. Registrar usuario
    console.log('1. Registrando usuario...');
    const registerResult = await registerUser('usuario@test.com', 'password123', 'Usuario Test') as any;
    console.log('Resultado registro:', registerResult);
    const token = registerResult.token;

    // 2. Obtener perfil
    console.log('\n2. Obteniendo perfil...');
    const profile = await getProfile(token);
    console.log('Perfil:', profile);

    // 3. Crear tarea
    console.log('\n3. Creando tarea...');
    const taskResult = await createTask(
      token,
      '3RCEkC6gU65qq8M86cNZ', // userId
      'Mi primera tarea',
      'Descripción de la tarea',
      'PENDIENTE', // status
      'ALTA', // priority
      '2024-04-15T17:00:00Z' // dueDate
    ) as any;
    console.log('Tarea creada:', taskResult);
    const taskId = taskResult.task.id;

    // 4. Obtener todas las tareas
    console.log('\n4. Obteniendo todas las tareas...');
    const allTasks = await getAllTasks(token);
    console.log('Tareas:', allTasks);

    // 5. Actualizar tarea
    console.log('\n5. Actualizando tarea...');
    const updateResult = await updateTask(token, taskId, undefined, undefined, undefined, 'FINALIZADA');
    console.log('Tarea actualizada:', updateResult);

    // 6. Obtener tareas finalizadas
    console.log('\n6. Obteniendo tareas finalizadas...');
    const completedTasks = await getTasksByStatus(token, 'FINALIZADA');
    console.log('Tareas finalizadas:', completedTasks);

    // 7. Logout
    console.log('\n7. Haciendo logout...');
    const logoutResult = await logout(token);
    console.log('Logout:', logoutResult);

  } catch (error) {
    console.error('Error:', error);
  }
}

// Descomenta para ejecutar el ejemplo
// main();

export {
  registerUser,
  loginUser,
  getProfile,
  updateProfile,
  logout,
  deleteUser,
  createTask,
  getAllTasks,
  getTaskById,
  getTasksByStatus,
  updateTask,
  updateTaskStatusPriority,
  deleteTask
};

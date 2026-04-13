import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  getTasksByStatus,
  updateTaskStatusPriority
} from '../controllers/taskController';

const router = Router();

// Todas las rutas de tareas requieren autenticación
router.use(authMiddleware);

// CRUD de tareas
router.post('/', createTask);
router.get('/', getTasks);
router.get('/status', getTasksByStatus);
router.get('/:taskId', getTaskById);
router.put('/:taskId', updateTask);
router.patch('/:taskId/status-priority', updateTaskStatusPriority);
router.delete('/:taskId', deleteTask);

export default router;

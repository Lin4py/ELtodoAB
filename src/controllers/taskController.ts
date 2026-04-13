import { Response } from 'express';
import { db } from '../config/firebase';
import { Task, CreateTaskRequest, UpdateTaskRequest, UpdateTaskStatusPriorityRequest } from '../models/types';
import { AuthenticatedRequest } from '../middleware/auth';

// Helper function to serialize task data for JSON response
const serializeTask = (task: any): any => {
  const result: any = {
    id: task.id,
    userId: task.userId,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority
  };

  // Convert dates to ISO strings
  if (task.dueDate) {
    result.dueDate = task.dueDate.toDate ? task.dueDate.toDate().toISOString() : new Date(task.dueDate).toISOString();
  }
  if (task.createdAt) {
    result.createdAt = task.createdAt.toDate ? task.createdAt.toDate().toISOString() : new Date(task.createdAt).toISOString();
  }
  if (task.updatedAt) {
    result.updatedAt = task.updatedAt.toDate ? task.updatedAt.toDate().toISOString() : new Date(task.updatedAt).toISOString();
  }

  return result;
};

export const createTask = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { userId, title, description, status = 'PENDIENTE', priority = 'MEDIA', dueDate } = req.body as CreateTaskRequest;

    if (!title) {
      res.status(400).json({ error: 'Title is required' });
      return;
    }

    // Verificar userId si viene en el body
    const taskUserId = userId || req.userId;
    if (userId && userId !== req.userId) {
      res.status(403).json({ error: 'Cannot create task for another user' });
      return;
    }

    const allowedPriorities = ['BAJA', 'MEDIA', 'ALTA'];
    const sanitizedPriority = allowedPriorities.includes(priority) ? priority : 'MEDIA';

    const allowedStatuses = ['EN CURSO', 'PENDIENTE', 'CANCELADA', 'FINALIZADA'];
    const sanitizedStatus = allowedStatuses.includes(status) ? status : 'PENDIENTE';

    let dueDateValue: Date | undefined;
    if (dueDate) {
      const parsed = new Date(dueDate);
      if (Number.isNaN(parsed.getTime())) {
        res.status(400).json({ error: 'Invalid dueDate format' });
        return;
      }
      dueDateValue = parsed;
    }

    const newTask: Task = {
      userId: taskUserId,
      title,
      description,
      status: sanitizedStatus,
      priority: sanitizedPriority,
      dueDate: dueDateValue,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const taskRef = await db.collection('tasks').add(newTask);

    res.status(201).json({
      message: 'Task created successfully',
      task: serializeTask({ ...newTask, id: taskRef.id })
    });
  } catch (error) {
    console.error('createTask error:', error instanceof Error ? error.stack || error.message : error);
    res.status(500).json({ error: 'Failed to create task' });
  }
};

export const getTasks = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const tasksSnapshot = await db.collection('tasks')
      .where('userId', '==', req.userId)
      .get();

    // Ordenar manualmente en memoria para evitar problemas de índices
    const tasks = tasksSnapshot.docs
      .map((doc: any) => serializeTask({
        ...doc.data(),
        id: doc.id
      }))
      .sort((a: any, b: any) => {
        const dateA = new Date(a.createdAt);
        const dateB = new Date(b.createdAt);
        return dateB.getTime() - dateA.getTime();
      });

    res.json({ tasks });
  } catch (error) {
    console.error('getTasks error:', error);
    res.status(500).json({ error: 'Failed to retrieve tasks' });
  }
};

export const getTaskById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { taskId } = req.params;

    const taskDoc = await db.collection('tasks').doc(taskId).get();

    if (!taskDoc.exists) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }

    const taskData = taskDoc.data() as Task;

    // Verificar que la tarea pertenece al usuario
    if (taskData.userId !== req.userId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    res.json({
      task: serializeTask({
        ...taskData,
        id: taskDoc.id
      })
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve task' });
  }
};

export const updateTask = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { taskId } = req.params;
    
    if (!taskId || taskId.trim() === '') {
      res.status(400).json({ error: 'Task ID is required' });
      return;
    }

    const { userId, title, description, status, priority, dueDate } = req.body as UpdateTaskRequest;

    const taskDoc = await db.collection('tasks').doc(taskId).get();

    if (!taskDoc.exists) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }

    const taskData = taskDoc.data() as Task;

    // Verificar que la tarea pertenece al usuario
    if (taskData.userId !== req.userId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    // Verificar userId si viene en el body
    if (userId && userId !== req.userId) {
      res.status(403).json({ error: 'Cannot update task for another user' });
      return;
    }

    const allowedPriorities = ['BAJA', 'MEDIA', 'ALTA'];
    const updateData: Partial<Task> = {
      updatedAt: new Date()
    };

    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (status !== undefined) updateData.status = status;
    if (priority !== undefined) updateData.priority = (allowedPriorities.includes(priority) ? priority : taskData.priority) as 'BAJA' | 'MEDIA' | 'ALTA';
    if (dueDate !== undefined) {
      const parsedDueDate = new Date(dueDate);
      if (isNaN(parsedDueDate.getTime())) {
        res.status(400).json({ error: 'Invalid dueDate format' });
        return;
      }
      updateData.dueDate = parsedDueDate;
    }

    await db.collection('tasks').doc(taskId).update(updateData);

    res.json({
      message: 'Task updated successfully',
      task: serializeTask({
        ...taskData,
        ...updateData,
        id: taskId
      })
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update task' });
  }
};

export const deleteTask = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { taskId } = req.params;

    const taskDoc = await db.collection('tasks').doc(taskId).get();

    if (!taskDoc.exists) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }

    const taskData = taskDoc.data() as Task;

    // Verificar que la tarea pertenece al usuario
    if (taskData.userId !== req.userId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    await db.collection('tasks').doc(taskId).delete();

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete task' });
  }
};

export const getTasksByStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { status } = req.query;
    const targetStatus = status as string;

    const tasksSnapshot = await db.collection('tasks')
      .where('userId', '==', req.userId)
      .where('status', '==', targetStatus)
      .get();

    const tasks = tasksSnapshot.docs
      .map((doc: any) => serializeTask({
        ...doc.data(),
        id: doc.id
      }))
      .sort((a: any, b: any) => {
        const dateA = new Date(a.createdAt);
        const dateB = new Date(b.createdAt);
        return dateB.getTime() - dateA.getTime();
      });

    res.json({ tasks });
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve tasks' });
  }
};

export const updateTaskStatusPriority = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { taskId } = req.params;
    
    if (!taskId || taskId.trim() === '') {
      res.status(400).json({ error: 'Task ID is required' });
      return;
    }

    const { status, priority } = req.body as UpdateTaskStatusPriorityRequest;

    if ((status === undefined || status === null) && (priority === undefined || priority === null)) {
      res.status(400).json({ error: 'At least one of status or priority must be provided' });
      return;
    }

    const taskDoc = await db.collection('tasks').doc(taskId).get();

    if (!taskDoc.exists) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }

    const taskData = taskDoc.data() as Task;

    // Verificar que la tarea pertenece al usuario
    if (taskData.userId !== req.userId) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const allowedPriorities = ['BAJA', 'MEDIA', 'ALTA'];
    const updateData: Partial<Task> = {
      updatedAt: new Date()
    };

    if (status !== undefined) updateData.status = status;
    if (priority !== undefined) updateData.priority = allowedPriorities.includes(priority) ? priority : taskData.priority;

    await db.collection('tasks').doc(taskId).update(updateData);

    res.json({
      message: 'Task status and priority updated successfully',
      task: serializeTask({
        ...taskData,
        ...updateData,
        id: taskId
      })
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update task status and priority' });
  }
};

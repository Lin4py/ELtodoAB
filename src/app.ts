import express from 'express';
import cors from 'cors';
import { errorHandler } from './middleware/auth';

// Cargar variables de entorno solo en desarrollo
if (process.env.NODE_ENV !== 'production') {
  require('dotenv').config();
}

const app = express();

// Middleware global
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check (accesible sin cargar rutas)
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'ELtodoAB backend is running' });
});

// Lazy Loading de rutas - Se cargan solo cuando se accede
// Rutas de usuarios (se cargan bajo demanda)
app.use('/users', async (req, res, next) => {
  try {
    const userRoutes = await import('./routes/userRoutes');
    userRoutes.default(req, res, next);
  } catch (error) {
    console.error('Error cargando rutas de usuarios:', error);
    res.status(500).json({ error: 'Failed to load user routes' });
  }
});

// Rutas de tareas (se cargan bajo demanda)
app.use('/tasks', async (req, res, next) => {
  try {
    const taskRoutes = await import('./routes/taskRoutes');
    taskRoutes.default(req, res, next);
  } catch (error) {
    console.error('Error cargando rutas de tareas:', error);
    res.status(500).json({ error: 'Failed to load task routes' });
  }
});

// Error handler
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

export default app;

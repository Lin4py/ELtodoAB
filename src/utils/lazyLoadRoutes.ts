import { Router, Request, Response, NextFunction } from 'express';

/**
 * Helper para lazy loading de módulos de rutas
 * Carga los módulos de rutas dinámicamente cuando se necesitan
 * @param modulePath Ruta del módulo a cargar (ej: './routes/userRoutes')
 * @returns Middleware que carga la ruta bajo demanda
 */
export const lazyLoadRoute = (modulePath: string): Router => {
  const router = Router();

  router.use(async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Cargar el módulo dinámicamente
      const module = await import(modulePath);
      const routeHandler = module.default;

      // Ejecutar el módulo de rutas cargado
      routeHandler(req, res, next);
    } catch (error) {
      console.error(`Error al cargar rutas desde ${modulePath}:`, error);
      res.status(500).json({ error: 'Failed to load routes' });
    }
  });

  return router;
};

/**
 * Alternativa más simple: cargador de rutas directo
 * Útil cuando necesitas cargar una ruta específica
 */
export const createLazyRoute = (modulePath: string): Router => {
  const router = Router();

  // Usar un middleware que carga el módulo dinámicamente
  router.use(async (req, res, next) => {
    const routes = await import(modulePath);
    routes.default(req, res, next);
  });

  return router;
};

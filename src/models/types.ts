export interface User {
  id: string;
  email: string;
  name: string;
  accessToken: string; // Token único para autenticación
  active: boolean; // Indica si el usuario está activo
  isVerified: boolean; // Indica si el email fue verificado
  verificationToken?: string; // Token para verificar email
  verificationTokenExpires?: Date; // Expiración del token de verificación
  sessionToken?: string; // Token de sesión para validar JWT activo
  createdAt: Date;
  updatedAt: Date;
}

export interface Task {
  userId: string;
  title: string;
  description?: string;
  status: 'EN CURSO' | 'PENDIENTE' | 'CANCELADA' | 'FINALIZADA';
  priority: 'BAJA' | 'MEDIA' | 'ALTA';
  dueDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthRequest {
  email: string;
}

export interface RegisterRequest {
  email: string;
  name: string;
}

export interface VerifyEmailRequest {
  email: string;
  verificationToken: string;
}

export interface CreateTaskRequest {
  userId?: string;
  title: string;
  description?: string;
  status?: 'EN CURSO' | 'PENDIENTE' | 'CANCELADA' | 'FINALIZADA';
  priority?: 'BAJA' | 'MEDIA' | 'ALTA';
  dueDate?: string;
}

export interface UpdateTaskRequest {
  userId?: string;
  title?: string;
  description?: string;
  status?: 'EN CURSO' | 'PENDIENTE' | 'CANCELADA' | 'FINALIZADA';
  priority?: string;
  dueDate?: string;
}

export interface UpdateTaskStatusPriorityRequest {
  status?: 'EN CURSO' | 'PENDIENTE' | 'CANCELADA' | 'FINALIZADA';
  priority?: 'BAJA' | 'MEDIA' | 'ALTA';
}

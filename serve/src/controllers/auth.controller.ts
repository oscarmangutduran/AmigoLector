import { Request, Response, NextFunction } from 'express';
import { registerUser, loginUser, googleLoginUser } from '../services/auth.service';
import { RegisterSchema, LoginSchema, GoogleLoginSchema } from '../validators/auth.validator';

export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    // Validación de entrada con Zod
    const data = RegisterSchema.parse(req.body);
    
    // Llamada al servicio
    const result = await registerUser(data);
    
    res.status(201).json({
      success: true,
      message: 'Usuario registrado exitosamente',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = LoginSchema.parse(req.body);
    const result = await loginUser(data);
    
    res.status(200).json({
      success: true,
      message: 'Inicio de sesión exitoso',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

export const googleLogin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = GoogleLoginSchema.parse(req.body);
    const result = await googleLoginUser(data.token);
    
    res.status(200).json({
      success: true,
      message: 'Inicio de sesión con Google exitoso',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

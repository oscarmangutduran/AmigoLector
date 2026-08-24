import { z } from 'zod';

export const RegisterSchema = z.object({
  email: z.string().email('Debe ser un correo electrónico válido'),
  username: z.string()
    .startsWith('@', 'El nombre de usuario debe empezar por @')
    .min(3, 'El nombre de usuario debe tener al menos 3 caracteres')
    .optional(),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
  name: z.string().min(1, 'El nombre es obligatorio'),
  lastName: z.string().min(1, 'El apellido es obligatorio'),
  profilePhoto: z.string().optional(),
  location: z.string().optional()
});

export const LoginSchema = z.object({
  email: z.string().email('Debe ser un correo electrónico válido'),
  password: z.string().min(1, 'La contraseña es obligatoria')
});

export const GoogleLoginSchema = z.object({
  token: z.string().min(1, 'El token de Google es obligatorio')
});

export const ForgotPasswordSchema = z.object({
  email: z.string().email('Debe ser un correo electrónico válido')
});

export const ResetPasswordSchema = z.object({
  email: z.string().email('Debe ser un correo electrónico válido'),
  code: z.string().length(6, 'El código debe tener 6 caracteres'),
  newPassword: z.string().min(6, 'La nueva contraseña debe tener al menos 6 caracteres')
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type GoogleLoginInput = z.infer<typeof GoogleLoginSchema>;
export type ForgotPasswordInput = z.infer<typeof ForgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof ResetPasswordSchema>;


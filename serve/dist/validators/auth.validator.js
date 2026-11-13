"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResetPasswordSchema = exports.ForgotPasswordSchema = exports.GoogleLoginSchema = exports.LoginSchema = exports.RegisterSchema = void 0;
const zod_1 = require("zod");
exports.RegisterSchema = zod_1.z.object({
    email: zod_1.z.string().email('Debe ser un correo electrónico válido'),
    username: zod_1.z.string()
        .startsWith('@', 'El nombre de usuario debe empezar por @')
        .min(3, 'El nombre de usuario debe tener al menos 3 caracteres')
        .optional(),
    password: zod_1.z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
    name: zod_1.z.string().min(1, 'El nombre es obligatorio'),
    lastName: zod_1.z.string().min(1, 'El apellido es obligatorio'),
    profilePhoto: zod_1.z.string().optional(),
    location: zod_1.z.string().optional()
});
exports.LoginSchema = zod_1.z.object({
    email: zod_1.z.string().email('Debe ser un correo electrónico válido'),
    password: zod_1.z.string().min(1, 'La contraseña es obligatoria')
});
exports.GoogleLoginSchema = zod_1.z.object({
    token: zod_1.z.string().min(1, 'El token de Google es obligatorio')
});
exports.ForgotPasswordSchema = zod_1.z.object({
    email: zod_1.z.string().email('Debe ser un correo electrónico válido')
});
exports.ResetPasswordSchema = zod_1.z.object({
    email: zod_1.z.string().email('Debe ser un correo electrónico válido'),
    code: zod_1.z.string().length(6, 'El código debe tener 6 caracteres'),
    newPassword: zod_1.z.string().min(6, 'La nueva contraseña debe tener al menos 6 caracteres')
});

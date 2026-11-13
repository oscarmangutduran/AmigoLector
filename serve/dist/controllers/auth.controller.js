"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.completePasswordReset = exports.requestPasswordReset = exports.googleLogin = exports.login = exports.register = void 0;
const auth_service_1 = require("../services/auth.service");
const auth_validator_1 = require("../validators/auth.validator");
const register = async (req, res, next) => {
    try {
        // Validación de entrada con Zod
        const data = auth_validator_1.RegisterSchema.parse(req.body);
        // Llamada al servicio
        const result = await (0, auth_service_1.registerUser)(data);
        res.status(201).json({
            success: true,
            message: 'Usuario registrado exitosamente',
            data: result
        });
    }
    catch (error) {
        next(error);
    }
};
exports.register = register;
const login = async (req, res, next) => {
    try {
        const data = auth_validator_1.LoginSchema.parse(req.body);
        const result = await (0, auth_service_1.loginUser)(data);
        res.status(200).json({
            success: true,
            message: 'Inicio de sesión exitoso',
            data: result
        });
    }
    catch (error) {
        next(error);
    }
};
exports.login = login;
const googleLogin = async (req, res, next) => {
    try {
        const data = auth_validator_1.GoogleLoginSchema.parse(req.body);
        const result = await (0, auth_service_1.googleLoginUser)(data.token);
        res.status(200).json({
            success: true,
            message: 'Inicio de sesión con Google exitoso',
            data: result
        });
    }
    catch (error) {
        next(error);
    }
};
exports.googleLogin = googleLogin;
const requestPasswordReset = async (req, res, next) => {
    try {
        const { ForgotPasswordSchema } = await Promise.resolve().then(() => __importStar(require('../validators/auth.validator')));
        const { forgotPassword } = await Promise.resolve().then(() => __importStar(require('../services/auth.service')));
        const data = ForgotPasswordSchema.parse(req.body);
        await forgotPassword(data.email);
        res.status(200).json({
            success: true,
            message: 'Si el correo existe, se ha enviado un enlace de recuperación',
        });
    }
    catch (error) {
        next(error);
    }
};
exports.requestPasswordReset = requestPasswordReset;
const completePasswordReset = async (req, res, next) => {
    try {
        const { ResetPasswordSchema } = await Promise.resolve().then(() => __importStar(require('../validators/auth.validator')));
        const { resetPassword } = await Promise.resolve().then(() => __importStar(require('../services/auth.service')));
        const data = ResetPasswordSchema.parse(req.body);
        await resetPassword(data);
        res.status(200).json({
            success: true,
            message: 'Contraseña actualizada exitosamente',
        });
    }
    catch (error) {
        next(error);
    }
};
exports.completePasswordReset = completePasswordReset;

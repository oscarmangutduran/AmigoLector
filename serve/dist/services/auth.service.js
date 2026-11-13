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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPassword = exports.forgotPassword = exports.googleLoginUser = exports.loginUser = exports.registerUser = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const google_auth_library_1 = require("google-auth-library");
const prisma_1 = __importDefault(require("../models/prisma"));
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-do-not-use-in-prod';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || 'TU_CLIENT_ID_AQUI';
const googleClient = new google_auth_library_1.OAuth2Client(GOOGLE_CLIENT_ID);
const registerUser = async (data) => {
    const existingUser = await prisma_1.default.user.findUnique({
        where: { email: data.email }
    });
    if (existingUser) {
        throw new Error('El correo electrónico ya está en uso');
    }
    // Generar username si no viene (e.g. '@juan1234')
    let finalUsername = data.username;
    if (!finalUsername) {
        const baseName = data.name.toLowerCase().replace(/\s+/g, '');
        finalUsername = `@${baseName}${Math.floor(Math.random() * 10000)}`;
    }
    const hashedPassword = await bcryptjs_1.default.hash(data.password, 10);
    const newUser = await prisma_1.default.user.create({
        data: {
            email: data.email,
            username: finalUsername,
            password: hashedPassword,
            name: data.name,
            lastName: data.lastName,
            profilePhoto: data.profilePhoto,
            location: data.location
        }
    });
    const { password, ...userWithoutPassword } = newUser;
    const token = jsonwebtoken_1.default.sign({ userId: newUser.id }, JWT_SECRET, { expiresIn: '7d' });
    return { user: userWithoutPassword, token };
};
exports.registerUser = registerUser;
const loginUser = async (data) => {
    const user = await prisma_1.default.user.findUnique({
        where: { email: data.email }
    });
    if (!user || !user.password) {
        throw new Error('Credenciales inválidas o el usuario fue creado con Google.');
    }
    const isPasswordValid = await bcryptjs_1.default.compare(data.password, user.password);
    if (!isPasswordValid) {
        throw new Error('Credenciales inválidas');
    }
    const { password, ...userWithoutPassword } = user;
    const token = jsonwebtoken_1.default.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
    return { user: userWithoutPassword, token };
};
exports.loginUser = loginUser;
const googleLoginUser = async (googleToken) => {
    const ticket = await googleClient.verifyIdToken({
        idToken: googleToken,
        audience: GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
        throw new Error('Token de Google inválido');
    }
    const { email, name, sub: googleId } = payload;
    let user = await prisma_1.default.user.findUnique({
        where: { email },
    });
    if (!user) {
        // Si no existe, lo creamos
        const baseName = (name || email.split('@')[0]).toLowerCase().replace(/\s+/g, '');
        const generatedUsername = `@${baseName}${Math.floor(Math.random() * 10000)}`;
        user = await prisma_1.default.user.create({
            data: {
                email,
                username: generatedUsername,
                name: name || '',
                googleId,
            },
        });
    }
    else if (!user.googleId) {
        // Si existe pero no tiene googleId enlazado, lo enlazamos
        user = await prisma_1.default.user.update({
            where: { email },
            data: { googleId },
        });
    }
    const { password, ...userWithoutPassword } = user;
    const token = jsonwebtoken_1.default.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
    return { user: userWithoutPassword, token };
};
exports.googleLoginUser = googleLoginUser;
const forgotPassword = async (email) => {
    const user = await prisma_1.default.user.findUnique({ where: { email } });
    if (!user) {
        // Para no revelar qué correos existen, simplemente decimos que si existe, se envió el correo.
        return true;
    }
    // Generar código de 6 dígitos
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    // Expiración: 15 minutos desde ahora
    const expires = new Date(Date.now() + 15 * 60 * 1000);
    await prisma_1.default.user.update({
        where: { email },
        data: {
            resetPasswordToken: resetCode,
            resetPasswordExpires: expires
        }
    });
    const { sendPasswordResetEmail } = await Promise.resolve().then(() => __importStar(require('./email.service')));
    await sendPasswordResetEmail(email, resetCode);
    return true;
};
exports.forgotPassword = forgotPassword;
const resetPassword = async (data) => {
    const user = await prisma_1.default.user.findUnique({ where: { email: data.email } });
    if (!user || user.resetPasswordToken !== data.code) {
        throw new Error('El código es incorrecto o ha expirado');
    }
    if (!user.resetPasswordExpires || user.resetPasswordExpires < new Date()) {
        throw new Error('El código ha expirado');
    }
    const hashedPassword = await bcryptjs_1.default.hash(data.newPassword, 10);
    await prisma_1.default.user.update({
        where: { email: data.email },
        data: {
            password: hashedPassword,
            resetPasswordToken: null,
            resetPasswordExpires: null
        }
    });
    return true;
};
exports.resetPassword = resetPassword;

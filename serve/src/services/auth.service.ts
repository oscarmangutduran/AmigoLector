import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import prisma from '../models/prisma';
import { RegisterInput, LoginInput } from '../validators/auth.validator';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-do-not-use-in-prod';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || 'TU_CLIENT_ID_AQUI';

const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

export const registerUser = async (data: RegisterInput) => {
  const existingUser = await prisma.user.findUnique({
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

  const hashedPassword = await bcrypt.hash(data.password, 10);

  const newUser = await prisma.user.create({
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
  
  const token = jwt.sign({ userId: newUser.id }, JWT_SECRET, { expiresIn: '7d' });

  return { user: userWithoutPassword, token };
};

export const loginUser = async (data: LoginInput) => {
  const user = await prisma.user.findUnique({
    where: { email: data.email }
  });

  if (!user || !user.password) {
    throw new Error('Credenciales inválidas o el usuario fue creado con Google.');
  }

  const isPasswordValid = await bcrypt.compare(data.password, user.password);

  if (!isPasswordValid) {
    throw new Error('Credenciales inválidas');
  }

  const { password, ...userWithoutPassword } = user;
  
  const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

  return { user: userWithoutPassword, token };
};

export const googleLoginUser = async (googleToken: string) => {
  const ticket = await googleClient.verifyIdToken({
    idToken: googleToken,
    audience: GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();
  if (!payload || !payload.email) {
    throw new Error('Token de Google inválido');
  }

  const { email, name, sub: googleId } = payload;

  let user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    // Si no existe, lo creamos
    const baseName = (name || email.split('@')[0]).toLowerCase().replace(/\s+/g, '');
    const generatedUsername = `@${baseName}${Math.floor(Math.random() * 10000)}`;
    
    user = await prisma.user.create({
      data: {
        email,
        username: generatedUsername,
        name: name || '',
        googleId,
      },
    });
  } else if (!user.googleId) {
    // Si existe pero no tiene googleId enlazado, lo enlazamos
    user = await prisma.user.update({
      where: { email },
      data: { googleId },
    });
  }

  const { password, ...userWithoutPassword } = user;
  const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

  return { user: userWithoutPassword, token };
};

export const forgotPassword = async (email: string) => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    // Para no revelar qué correos existen, simplemente decimos que si existe, se envió el correo.
    return true; 
  }

  // Generar código de 6 dígitos
  const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
  // Expiración: 15 minutos desde ahora
  const expires = new Date(Date.now() + 15 * 60 * 1000);

  await prisma.user.update({
    where: { email },
    data: {
      resetPasswordToken: resetCode,
      resetPasswordExpires: expires
    }
  });

  const { sendPasswordResetEmail } = await import('./email.service');
  await sendPasswordResetEmail(email, resetCode);
  return true;
};

export const resetPassword = async (data: import('../validators/auth.validator').ResetPasswordInput) => {
  const user = await prisma.user.findUnique({ where: { email: data.email } });

  if (!user || user.resetPasswordToken !== data.code) {
    throw new Error('El código es incorrecto o ha expirado');
  }

  if (!user.resetPasswordExpires || user.resetPasswordExpires < new Date()) {
    throw new Error('El código ha expirado');
  }

  const hashedPassword = await bcrypt.hash(data.newPassword, 10);

  await prisma.user.update({
    where: { email: data.email },
    data: {
      password: hashedPassword,
      resetPasswordToken: null,
      resetPasswordExpires: null
    }
  });

  return true;
};

import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User';
import crypto from 'crypto';
import { sendResetEmail, sendWelcomeEmail } from '../utils/email';
import { OAuth2Client } from 'google-auth-library';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_key_123';

const registerSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
  name: z.string().min(2),
  lastName: z.string().optional(),
  nickname: z.string().min(2),
  profilePicture: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().trim(),
  password: z.string(),
});

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, name, lastName, nickname, profilePicture } = registerSchema.parse(req.body);

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      res.status(400).json({ message: 'El correo electrónico ya está registrado.' });
      return;
    }

    const existingNickname = await User.findOne({ where: { nickname } });
    if (existingNickname) {
      res.status(400).json({ message: 'El nick de lector ya está en uso. Por favor, elige otro.' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    // Generate unique PIN
    let pinAssigned = false;
    let pin = '';
    while (!pinAssigned) {
      pin = '#' + crypto.randomBytes(3).toString('hex').toUpperCase();
      const existingPin = await User.findOne({ where: { pin } });
      if (!existingPin) {
        pinAssigned = true;
      }
    }

    const user = await User.create({
      email,
      password: hashedPassword,
      name,
      lastName,
      nickname,
      profilePicture,
      pin
    });

    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });

    // Send welcome email asynchronously
    sendWelcomeEmail(user.email, user.name).catch((err) => {
      console.error('Failed to send welcome email:', err);
    });

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: { id: user.id, email: user.email, name: user.name, nickname: user.nickname, profilePicture: user.profilePicture, pin: user.pin },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const err = error as any;
      const errorsList = err.issues || err.errors || [];
      const errorMsg = Array.isArray(errorsList) ? errorsList.map((e: any) => `${e.path?.join('.') || 'Campo'}: ${e.message}`).join(', ') : 'Error de validación';
      res.status(400).json({ message: `Campos inválidos: ${errorMsg}` });
    } else {
      console.error('FULL REGISTER ERROR:', error);
      res.status(500).json({ 
        message: 'Server error', 
        error: error instanceof Error ? error.message : JSON.stringify(error)
      });
    }
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    console.log('Login Attempt -> Email:', email, 'Password length:', password.length, 'Password:', password);

    const user = await User.findOne({ where: { email } });
    if (!user) {
      console.log('User not found for email:', email);
      res.status(401).json({ message: 'Invalid credentials (user not found)' });
      return;
    }

    const isMatch = user.password && await bcrypt.compare(password, user.password);
    if (!isMatch) {
      console.log('Password mismatch for user:', email);
      res.status(401).json({ message: 'Invalid credentials (password mismatch)' });
      return;
    }

    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, email: user.email, name: user.name, nickname: user.nickname, profilePicture: user.profilePicture, pin: user.pin },
    });
  } catch (error) {
    console.error('FULL LOGIN ERROR:', error);
    if (error instanceof z.ZodError) {
      const err = error as any;
      const errorsList = err.issues || err.errors || [];
      const errorMsg = Array.isArray(errorsList) ? errorsList.map((e: any) => `${e.path?.join('.') || 'Campo'}: ${e.message}`).join(', ') : 'Error de validación';
      res.status(400).json({ message: `Campos inválidos: ${errorMsg}` });
    } else {
      res.status(500).json({ message: 'Server error', error });
    }
  }
};

// ==========================================
// MOCK OAUTH FLOWS (Pending real credentials)
// ==========================================

export const googleLogin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      res.status(400).json({ message: 'No Google ID Token provided' });
      return;
    }

    let payload: any;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID || '',
      });
      payload = (ticket as any).getPayload();
    } catch (e) {
      console.error('Google token verification failed:', e);
      res.status(401).json({ message: 'Invalid Google Token' });
      return;
    }

    if (!payload || !payload.email) {
      res.status(400).json({ message: 'Invalid payload from Google' });
      return;
    }

    const { email, name, sub: googleId, picture } = payload;

    let user = await User.findOne({ where: { email } });
    
    if (!user) {
      // Generate a default nickname
      const baseNickname = email.split('@')[0];
      let nickname = baseNickname;
      let counter = 1;
      let existingNickname = await User.findOne({ where: { nickname } });
      while (existingNickname) {
        nickname = `${baseNickname}${counter}`;
        counter++;
        existingNickname = await User.findOne({ where: { nickname } });
      }

      // Generate pin
      let pinAssigned = false;
      let pin = '';
      while (!pinAssigned) {
        pin = '#' + crypto.randomBytes(3).toString('hex').toUpperCase();
        const existingPin = await User.findOne({ where: { pin } });
        if (!existingPin) {
          pinAssigned = true;
        }
      }

      // Create user without password
      user = await User.create({ 
        email, 
        name: name || 'Google User', 
        nickname,
        googleId,
        profilePicture: picture,
        pin
      });

      // Send welcome email asynchronously for new Google user
      sendWelcomeEmail(user.email, user.name).catch((err) => {
        console.error('Failed to send welcome email to Google user:', err);
      });
    } else {
      // Link Google ID if not linked
      if (!user.googleId) {
        user.googleId = googleId;
        await user.save();
      }
    }

    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      message: 'Google login successful',
      token,
      user: { id: user.id, email: user.email, name: user.name, nickname: user.nickname, profilePicture: user.profilePicture, pin: user.pin },
    });
  } catch (error) {
    console.error('Google login error:', error);
    res.status(500).json({ message: 'Server error', error: error instanceof Error ? error.message : JSON.stringify(error) });
  }
};

export const goodreadsLogin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, name, goodreadsId } = req.body;

    if (!email || !goodreadsId) {
      res.status(400).json({ message: 'Missing Goodreads user data' });
      return;
    }

    let user = await User.findOne({ where: { email } });
    
    if (!user) {
      user = await User.create({ email, name: name || 'Goodreads User', goodreadsId });

      // Send welcome email asynchronously for new Goodreads user
      sendWelcomeEmail(user.email, user.name).catch((err) => {
        console.error('Failed to send welcome email to Goodreads user:', err);
      });
    } else {
      if (!user.goodreadsId) {
        user.goodreadsId = goodreadsId;
        await user.save();
      }
    }

    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      message: 'Goodreads login successful',
      token,
      user: { id: user.id, email: user.email, name: user.name },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error });
  }
};

export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ message: 'El correo es requerido' });
      return;
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      res.status(404).json({ message: 'Ese correo electrónico no está registrado.' });
      return;
    }

    // Generate random 6-digit code instead of long token, easier to type in mobile app
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    
    user.resetPasswordToken = resetCode;
    user.resetPasswordExpires = new Date(Date.now() + 3600000); // 1 hour
    await user.save();

    const previewUrl = await sendResetEmail(user.email, resetCode);

    res.status(200).json({ 
      message: 'Te hemos enviado las instrucciones al correo.',
      previewUrl // Sending back for development purposes, remove in production
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error });
  }
};

export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { token, newPassword } = req.body;
    
    if (!token || !newPassword) {
      res.status(400).json({ message: 'Faltan campos' });
      return;
    }

    // Since we're using mock tokens for now we don't have Op imported, so let's check date in code or add Op
    const user = await User.findOne({ where: { resetPasswordToken: token } });

    if (!user) {
      res.status(400).json({ message: 'El código es inválido o ha caducado.' });
      return;
    }

    if (!user.resetPasswordExpires || user.resetPasswordExpires < new Date()) {
      res.status(400).json({ message: 'El código ha caducado.' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    user.password = hashedPassword;
    (user as any).resetPasswordToken = null;
    (user as any).resetPasswordExpires = null;
    await user.save();

    res.status(200).json({ message: 'Contraseña actualizada correctamente.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error });
  }
};

"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendPasswordResetEmail = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
// Creamos un transportador reutilizable
let transporter = null;
const createTransporter = async () => {
    if (transporter)
        return transporter;
    const emailUser = process.env.EMAIL_USER;
    const emailPass = process.env.EMAIL_PASS;
    if (emailUser && emailPass) {
        // Usar configuración real (ej. Gmail)
        transporter = nodemailer_1.default.createTransport({
            service: 'gmail', // Usa el servicio de Gmail preconfigurado
            auth: {
                user: emailUser,
                pass: emailPass,
            },
        });
    }
    else {
        // Si no hay variables de entorno, usamos Ethereal (falsas)
        console.warn("⚠️ No se encontraron EMAIL_USER y EMAIL_PASS en .env. Usando Ethereal Email (falso).");
        const testAccount = await nodemailer_1.default.createTestAccount();
        transporter = nodemailer_1.default.createTransport({
            host: "smtp.ethereal.email",
            port: 587,
            secure: false,
            auth: {
                user: testAccount.user,
                pass: testAccount.pass,
            },
        });
    }
    return transporter;
};
const sendPasswordResetEmail = async (to, resetCode) => {
    try {
        const mailTransporter = await createTransporter();
        const info = await mailTransporter.sendMail({
            from: '"Amigo Lector" <no-reply@amigolector.com>',
            to,
            subject: "Recuperación de Contraseña",
            text: `Tu código de recuperación es: ${resetCode}`,
            html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2 style="color: #4A5043;">Recuperación de Contraseña</h2>
          <p>Has solicitado restablecer tu contraseña. Utiliza el siguiente código de 6 dígitos en la aplicación:</p>
          <div style="background-color: #F2F0E6; padding: 16px; border-radius: 8px; text-align: center; margin: 20px 0;">
            <h1 style="color: #4A5043; letter-spacing: 4px; margin: 0;">${resetCode}</h1>
          </div>
          <p style="color: #5C6053; font-size: 14px;">Este código expirará en 15 minutos.</p>
          <p style="color: #888; font-size: 12px; margin-top: 40px;">Si no has solicitado esto, ignora este correo.</p>
        </div>
      `,
        });
        console.log("Mensaje enviado: %s", info.messageId);
        console.log("URL de previsualización (Ethereal): %s", nodemailer_1.default.getTestMessageUrl(info));
        return true;
    }
    catch (error) {
        console.error("Error enviando email:", error);
        return false;
    }
};
exports.sendPasswordResetEmail = sendPasswordResetEmail;

import nodemailer, { SendMailOptions } from 'nodemailer';

function createTransporter(host?: string, port?: number, secure?: boolean) {
  const user = process.env.SMTP_USER || 'hola@oscarmangutdev.es';
  const pass = process.env.SMTP_PASS || 'Londres2025';
  const resolvedHost = host || process.env.SMTP_HOST || 'mail.oscarmangutdev.es';
  const resolvedPort = port || Number(process.env.SMTP_PORT) || 465;
  const resolvedSecure = secure !== undefined ? secure : process.env.SMTP_SECURE !== 'false';

  return nodemailer.createTransport({
    host: resolvedHost,
    port: resolvedPort,
    secure: resolvedSecure,
    auth: { user, pass },
    tls: { rejectUnauthorized: false },
  });
}

async function sendMailWithFallback(mailOptions: SendMailOptions): Promise<boolean> {
  const user = process.env.SMTP_USER || 'hola@oscarmangutdev.es';
  const from = `"AmigoLector" <${user}>`;
  const options = { ...mailOptions, from };

  const candidates: Array<{ host: string; port: number; secure: boolean }> = [
    {
      host: process.env.SMTP_HOST || 'mail.oscarmangutdev.es',
      port: Number(process.env.SMTP_PORT) || 465,
      secure: process.env.SMTP_SECURE !== 'false',
    },
    { host: 'smtp.hostinger.com', port: 465, secure: true },
    { host: 'mail.oscarmangutdev.es', port: 587, secure: false },
  ];

  for (const cfg of candidates) {
    try {
      const transporter = createTransporter(cfg.host, cfg.port, cfg.secure);
      await transporter.sendMail(options);
      console.log(`[email] Enviado correctamente a ${mailOptions.to} vía ${cfg.host}:${cfg.port}`);
      return true;
    } catch (err: any) {
      console.warn(`[email] Falló envío por ${cfg.host}:${cfg.port}: ${err?.message || err}`);
    }
  }
  return false;
}

export async function sendWelcomeEmail(to: string, name: string): Promise<boolean> {
  return sendMailWithFallback({
    to,
    subject: '¡Bienvenido a AmigoLector! 📚',
    html: `
      <div style="font-family: Georgia, serif; background:#FAF7F2; padding:28px; color:#1E293B; border-radius:14px; border:1px solid #E8E0D5;">
        <h2 style="color:#B84E27; margin-top:0;">¡Hola ${name}!</h2>
        <p style="font-family: sans-serif; font-size:15px; line-height:1.6;">
          Tu cuenta en <strong>AmigoLector</strong> se ha creado correctamente. Ya puedes conectar con otros lectores, organizar tus libros y participar en salas de lectura.
        </p>
        <p style="font-family: sans-serif; font-size:13px; color:#64748B; margin-top:20px;">
          Un abrazo,<br/>El equipo de AmigoLector
        </p>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail(
  to: string,
  name: string,
  resetCode: string
): Promise<boolean> {
  return sendMailWithFallback({
    to,
    subject: 'Recuperación de contraseña — AmigoLector',
    html: `
      <div style="font-family: Georgia, serif; background:#FAF7F2; padding:28px; color:#1E293B; border-radius:14px; border:1px solid #E8E0D5;">
        <h2 style="color:#B84E27; margin-top:0;">Recupera tu contraseña</h2>
        <p style="font-family: sans-serif; font-size:15px; line-height:1.6;">
          Hola <strong>${name}</strong>, hemos recibido una solicitud para restablecer tu contraseña en AmigoLector.
        </p>
        <div style="background:#FFFFFF; border:1px solid #D8CFC2; border-radius:10px; padding:16px; text-align:center; margin:18px 0;">
          <span style="font-family: monospace; font-size:26px; font-weight:bold; letter-spacing:6px; color:#B84E27;">
            ${resetCode}
          </span>
        </div>
        <p style="font-family: sans-serif; font-size:13px; color:#64748B;">
          Introduce este código en la aplicación (válido durante 15 minutos). Si no fuiste tú, puedes ignorar este correo.
        </p>
      </div>
    `,
  });
}

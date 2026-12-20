import nodemailer, { SendMailOptions } from 'nodemailer';

const DEFAULT_SMTP_USER = 'hola@oscarmangutdev.es';
const DEFAULT_SMTP_HOST = 'smtp.strato.com';
const APP_URL = (process.env.FRONTEND_ORIGIN || 'https://amigolector.vercel.app').replace(/\/+$/, '');

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createTransporter(host: string, port: number, secure: boolean, user: string, pass: string) {
  return nodemailer.createTransport({
    host,
    port,
    secure,
    connectionTimeout: 7000,
    greetingTimeout: 7000,
    socketTimeout: 10000,
    auth: { user, pass },
    tls: {
      rejectUnauthorized: false,
    },
  });
}

async function sendMailWithFallback(mailOptions: SendMailOptions): Promise<boolean> {
  const user = (process.env.SMTP_USER || DEFAULT_SMTP_USER).trim();
  const pass = (process.env.SMTP_PASS || '').trim();

  if (!pass) {
    console.warn('[email] SMTP_PASS no está configurada; no se pudo enviar el correo a', mailOptions.to);
    return false;
  }

  const from = `"AmigoLector" <${user}>`;
  const options: SendMailOptions = {
    ...mailOptions,
    from,
    replyTo: user,
  };

  const primaryHost = (process.env.SMTP_HOST || DEFAULT_SMTP_HOST).trim();
  const primaryPort = Number(process.env.SMTP_PORT) || 465;
  const primarySecure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE !== 'false'
      : primaryPort === 465;

  const rawCandidates: Array<{ host: string; port: number; secure: boolean }> = [
    { host: primaryHost, port: primaryPort, secure: primarySecure },
    { host: 'smtp.strato.com', port: 465, secure: true },
    { host: 'smtp.strato.com', port: 587, secure: false },
  ];

  // Evitar intentos duplicados con el mismo host/puerto
  const seen = new Set<string>();
  const candidates = rawCandidates.filter((cfg) => {
    const key = `${cfg.host}:${cfg.port}:${cfg.secure}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  for (const cfg of candidates) {
    try {
      const transporter = createTransporter(cfg.host, cfg.port, cfg.secure, user, pass);
      await transporter.sendMail(options);
      console.log(`[email] Enviado correctamente a ${mailOptions.to} vía ${cfg.host}:${cfg.port}`);
      return true;
    } catch (err: any) {
      console.warn(`[email] Falló envío por ${cfg.host}:${cfg.port}: ${err?.message || err}`);
      // Si falla autenticación (contraseña incorrecta), no hace falta reintentar otros puertos del mismo proveedor
      if (err?.code === 'EAUTH') {
        break;
      }
    }
  }
  return false;
}

export async function sendWelcomeEmail(
  to: string,
  name: string,
  username?: string
): Promise<boolean> {
  const safeName = escapeHtml(name.trim() || 'Lector');
  const safeUsername = username ? escapeHtml(username.replace(/^@/, '').trim()) : '';
  const usernameLine = safeUsername
    ? `<p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size:14px; color:#475569; margin:0 0 18px;">Tu nombre de usuario es <strong>@${safeUsername}</strong>.</p>`
    : '';

  return sendMailWithFallback({
    to,
    subject: '¡Bienvenido a AmigoLector! Tu alta se ha completado 📚',
    text: `¡Hola ${name.trim() || 'Lector'}!\n\nTe confirmamos que te has dado de alta correctamente en AmigoLector${
      username ? ` (@${username.replace(/^@/, '').trim()})` : ''
    }.\n\nYa puedes organizar tu estantería, conectar con otros lectores, recomendar libros y participar en salas de lectura.\n\nEntra cuando quieras en: ${APP_URL}\n\nUn abrazo,\nEl equipo de AmigoLector (${DEFAULT_SMTP_USER})`,
    html: `
      <div style="font-family: Georgia, serif; background:#FAF7F2; padding:32px 24px; color:#1E293B; max-width:540px; margin:0 auto; border-radius:16px; border:1px solid #E8E0D5;">
        <div style="text-align:center; margin-bottom:20px;">
          <span style="display:inline-block; font-size:26px; font-weight:700; color:#1E293B; letter-spacing:-0.4px;">AmigoLector</span>
          <div style="width:48px; height:3px; background:#C85A32; border-radius:2px; margin:10px auto 0;"></div>
        </div>
        <h2 style="color:#C85A32; margin:0 0 14px; font-size:22px;">¡Hola, ${safeName}!</h2>
        <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size:15px; line-height:1.65; margin:0 0 14px;">
          Te confirmamos que te has dado de alta correctamente en <strong>AmigoLector</strong>.
        </p>
        ${usernameLine}
        <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size:15px; line-height:1.65; margin:0 0 22px;">
          Ya puedes empezar a organizar tus lecturas, conectar con amigos lectores, recomendar tus libros favoritos y participar en salas de lectura en tiempo real.
        </p>
        <div style="text-align:center; margin:24px 0;">
          <a href="${APP_URL}" style="display:inline-block; background:#C85A32; color:#FFFFFF; text-decoration:none; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size:15px; font-weight:700; padding:12px 26px; border-radius:999px;">
            Abrir AmigoLector
          </a>
        </div>
        <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size:13px; color:#64748B; margin:24px 0 0; border-top:1px solid #E8E0D5; padding-top:16px;">
          Un abrazo,<br/>
          <strong>El equipo de AmigoLector</strong><br/>
          <span style="color:#94A3B8;">${DEFAULT_SMTP_USER}</span>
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
  const safeName = escapeHtml(name.trim() || 'Lector');
  const safeCode = escapeHtml(resetCode);

  return sendMailWithFallback({
    to,
    subject: 'Recuperación de contraseña — AmigoLector',
    text: `Hola ${name.trim() || 'Lector'},\n\nTu código para restablecer la contraseña en AmigoLector es: ${resetCode} (válido durante 15 minutos).\n\nSi no lo solicitaste, puedes ignorar este correo.`,
    html: `
      <div style="font-family: Georgia, serif; background:#FAF7F2; padding:28px; color:#1E293B; max-width:540px; margin:0 auto; border-radius:14px; border:1px solid #E8E0D5;">
        <h2 style="color:#B84E27; margin-top:0;">Recupera tu contraseña</h2>
        <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size:15px; line-height:1.6;">
          Hola <strong>${safeName}</strong>, hemos recibido una solicitud para restablecer tu contraseña en AmigoLector.
        </p>
        <div style="background:#FFFFFF; border:1px solid #D8CFC2; border-radius:10px; padding:16px; text-align:center; margin:18px 0;">
          <span style="font-family: monospace; font-size:26px; font-weight:bold; letter-spacing:6px; color:#B84E27;">
            ${safeCode}
          </span>
        </div>
        <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size:13px; color:#64748B;">
          Introduce este código en la aplicación (válido durante 15 minutos). Si no fuiste tú, puedes ignorar este correo.
        </p>
      </div>
    `,
  });
}

export async function sendPasswordChangedEmail(to: string, name: string): Promise<boolean> {
  const safeName = escapeHtml(name.trim() || 'Lector');
  const changedAt = new Date().toLocaleString('es-ES', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'Europe/Madrid',
  });

  return sendMailWithFallback({
    to,
    subject: 'Tu contraseña de AmigoLector ha sido cambiada 🔒',
    text: `Hola ${name.trim() || 'Lector'},\n\nTe confirmamos que la contraseña de tu cuenta de AmigoLector se ha actualizado correctamente (${changedAt}).\n\nYa puedes iniciar sesión con tu nueva contraseña en: ${APP_URL}\n\nSi no realizaste este cambio, restablece tu contraseña de inmediato o escríbenos a ${DEFAULT_SMTP_USER}.\n\nUn abrazo,\nEl equipo de AmigoLector`,
    html: `
      <div style="font-family: Georgia, serif; background:#FAF7F2; padding:32px 24px; color:#1E293B; max-width:540px; margin:0 auto; border-radius:16px; border:1px solid #E8E0D5;">
        <div style="text-align:center; margin-bottom:20px;">
          <span style="display:inline-block; font-size:26px; font-weight:700; color:#1E293B; letter-spacing:-0.4px;">AmigoLector</span>
          <div style="width:48px; height:3px; background:#C85A32; border-radius:2px; margin:10px auto 0;"></div>
        </div>
        <h2 style="color:#C85A32; margin:0 0 14px; font-size:22px;">Contraseña actualizada</h2>
        <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size:15px; line-height:1.65; margin:0 0 14px;">
          Hola <strong>${safeName}</strong>, te confirmamos que la contraseña de tu cuenta en <strong>AmigoLector</strong> se ha cambiado correctamente el <strong>${escapeHtml(changedAt)}</strong>.
        </p>
        <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size:14px; line-height:1.6; color:#475569; margin:0 0 22px;">
          Si no realizaste este cambio, te recomendamos restablecer tu contraseña de inmediato o escribirnos a <a href="mailto:${DEFAULT_SMTP_USER}" style="color:#C85A32;">${DEFAULT_SMTP_USER}</a>.
        </p>
        <div style="text-align:center; margin:24px 0;">
          <a href="${APP_URL}" style="display:inline-block; background:#C85A32; color:#FFFFFF; text-decoration:none; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size:15px; font-weight:700; padding:12px 26px; border-radius:999px;">
            Iniciar sesión en AmigoLector
          </a>
        </div>
        <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size:13px; color:#64748B; margin:24px 0 0; border-top:1px solid #E8E0D5; padding-top:16px;">
          Un abrazo,<br/>
          <strong>El equipo de AmigoLector</strong><br/>
          <span style="color:#94A3B8;">${DEFAULT_SMTP_USER}</span>
        </p>
      </div>
    `,
  });
}

export async function sendAccountDeletedEmail(to: string, name: string): Promise<boolean> {
  const safeName = escapeHtml(name.trim() || 'Lector');

  return sendMailWithFallback({
    to,
    subject: 'Tu cuenta de AmigoLector ha sido dada de baja',
    text: `Hola ${name.trim() || 'Lector'},\n\nTe confirmamos que tu cuenta en AmigoLector y todos los datos asociados se han eliminado correctamente.\n\nSentimos verte marchar. Si algún día quieres volver a nuestra comunidad de lectura, siempre serás bienvenido en ${APP_URL}.\n\nUn abrazo,\nEl equipo de AmigoLector (${DEFAULT_SMTP_USER})`,
    html: `
      <div style="font-family: Georgia, serif; background:#FAF7F2; padding:32px 24px; color:#1E293B; max-width:540px; margin:0 auto; border-radius:16px; border:1px solid #E8E0D5;">
        <div style="text-align:center; margin-bottom:20px;">
          <span style="display:inline-block; font-size:26px; font-weight:700; color:#1E293B; letter-spacing:-0.4px;">AmigoLector</span>
          <div style="width:48px; height:3px; background:#C85A32; border-radius:2px; margin:10px auto 0;"></div>
        </div>
        <h2 style="color:#C85A32; margin:0 0 14px; font-size:22px;">Hasta pronto, ${safeName}</h2>
        <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size:15px; line-height:1.65; margin:0 0 14px;">
          Te confirmamos que tu cuenta en <strong>AmigoLector</strong> ha sido dada de baja y todos tus datos han sido eliminados de forma permanente.
        </p>
        <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size:14px; line-height:1.6; color:#475569; margin:0 0 18px;">
          Si algún día decides volver a nuestra comunidad de lectura, estaremos encantados de recibirte de nuevo.
        </p>
        <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size:13px; color:#64748B; margin:24px 0 0; border-top:1px solid #E8E0D5; padding-top:16px;">
          Un abrazo,<br/>
          <strong>El equipo de AmigoLector</strong><br/>
          <span style="color:#94A3B8;">${DEFAULT_SMTP_USER}</span>
        </p>
      </div>
    `,
  });
}

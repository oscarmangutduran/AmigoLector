import nodemailer from 'nodemailer';

// Utilizaremos Ethereal Mail por defecto para entorno de desarrollo.
// Ethereal crea cuentas de prueba sobre la marcha y nos da URLs para previsualizar los correos enviados.
let transporter: nodemailer.Transporter | null = null;

export const sendResetEmail = async (email: string, token: string) => {
  if (!transporter) {
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      // Use real SMTP credentials (e.g. Gmail)
      transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    } else {
      // Generate test SMTP service account from ethereal.email
      const testAccount = await nodemailer.createTestAccount();

      // Create a SMTP transporter object
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false, // true for 465, false for other ports
        auth: {
          user: testAccount.user, // generated ethereal user
          pass: testAccount.pass, // generated ethereal password
        },
      });
    }
  }

  const message = {
    from: '"AmigoLector App" <noreply@amigolector.com>', // sender address
    to: email, // list of receivers
    subject: 'Recuperación de Contraseña', // Subject line
    text: `Hola,\n\nHas solicitado restablecer tu contraseña. Tu código de recuperación es:\n\n${token}\n\nIngresa este código en la aplicación para cambiar tu contraseña.\n\nSi no fuiste tú, ignora este correo.`, 
    html: `<div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
            <h2>Recuperación de Contraseña</h2>
            <p>Hola,</p>
            <p>Has solicitado restablecer tu contraseña. Tu código de recuperación es:</p>
            <h1 style="color: #ef233c; letter-spacing: 2px;">${token}</h1>
            <p>Ingresa este código en la aplicación para cambiar tu contraseña.</p>
            <hr />
            <p style="font-size: 12px; color: #999;">Si no fuiste tú, por favor ignora este correo.</p>
          </div>`, // html body
  };

  const info = await transporter.sendMail(message);

  console.log('Message sent: %s', info.messageId);
  
  // Preview only available when sending through an Ethereal account
  if (!process.env.SMTP_USER) {
    console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
    return nodemailer.getTestMessageUrl(info);
  }
  
  return null;
};

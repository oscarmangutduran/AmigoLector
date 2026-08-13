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

export const sendWelcomeEmail = async (email: string, name: string) => {
  if (!transporter) {
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    } else {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
    }
  }

  const message = {
    from: '"AmigoLector App" <noreply@amigolector.com>',
    to: email,
    subject: '¡Bienvenido a AmigoLector!',
    text: `Hola ${name},\n\n¡Bienvenido a AmigoLector! Estamos muy felices de tenerte en nuestra comunidad de lectores.\n\nPrepárate para descubrir nuevos libros, hacer amigos y unirte a salas de lectura increíbles.\n\nEl equipo de AmigoLector`,
    html: `<div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px;">
            <div style="text-align: center; margin-bottom: 20px;">
              <h1 style="color: #ef233c;">¡Bienvenido a AmigoLector!</h1>
            </div>
            <p style="font-size: 16px;">Hola <strong>${name}</strong>,</p>
            <p style="font-size: 16px; line-height: 1.5;">Estamos muy felices de tenerte en nuestra comunidad de lectores. En AmigoLector podrás:</p>
            <ul style="font-size: 16px; line-height: 1.5; color: #555;">
              <li>Descubrir tus próximas lecturas favoritas.</li>
              <li>Conectar con otros lectores apasionados.</li>
              <li>Participar en salas de lectura en tiempo real.</li>
            </ul>
            <p style="font-size: 16px; line-height: 1.5;">¡Empieza tu aventura literaria hoy mismo!</p>
            <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="font-size: 12px; color: #999; text-align: center;">El equipo de AmigoLector</p>
          </div>`,
  };

  const info = await transporter.sendMail(message);

  console.log('Welcome Message sent: %s', info.messageId);
  
  if (!process.env.SMTP_USER) {
    console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
    return nodemailer.getTestMessageUrl(info);
  }
  
  return null;
};

export const sendDeleteAccountEmail = async (email: string, name: string) => {
  if (!transporter) {
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    } else {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
    }
  }

  const message = {
    from: '"AmigoLector App" <noreply@amigolector.com>',
    to: email,
    subject: 'Confirmación de baja de cuenta - AmigoLector',
    text: `Hola ${name},\n\nTe confirmamos que tu cuenta en AmigoLector ha sido eliminada exitosamente.\n\nLamentamos que te vayas. Si alguna vez deseas volver, ¡las puertas siempre estarán abiertas para ti!\n\nEl equipo de AmigoLector`,
    html: `<div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px;">
            <div style="text-align: center; margin-bottom: 20px;">
              <h1 style="color: #ef233c;">Cuenta Eliminada</h1>
            </div>
            <p style="font-size: 16px;">Hola <strong>${name}</strong>,</p>
            <p style="font-size: 16px; line-height: 1.5;">Te confirmamos que tu cuenta en AmigoLector ha sido <strong>eliminada exitosamente</strong>, junto con todos tus datos.</p>
            <p style="font-size: 16px; line-height: 1.5;">Lamentamos mucho que te vayas. Si alguna vez decides regresar a nuestra comunidad, ¡estaremos felices de recibirte!</p>
            <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="font-size: 12px; color: #999; text-align: center;">El equipo de AmigoLector</p>
          </div>`,
  };

  const info = await transporter.sendMail(message);

  console.log('Delete Account Message sent: %s', info.messageId);
  
  if (!process.env.SMTP_USER) {
    console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
    return nodemailer.getTestMessageUrl(info);
  }
  
  return null;
};

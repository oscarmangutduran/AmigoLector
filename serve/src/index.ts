import dotenv from 'dotenv';

dotenv.config();

async function start(): Promise<void> {
  const { default: app } = await import('./app');
  const port = Number(process.env.PORT) || 4000;
  app.listen(port, () => {
    console.log(`[server]: Servidor escuchando en http://localhost:${port}`);
  });
}

start();

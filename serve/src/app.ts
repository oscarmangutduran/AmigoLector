import express, { Express } from 'express';
import cors from 'cors';
import healthRoutes from './routes/health.routes';
import apiRoutes from './routes/api.routes';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler';

const app: Express = express();

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ limit: '15mb', extended: true }));

app.use('/health', healthRoutes);
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
}, apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;

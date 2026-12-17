import 'dotenv/config';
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
app.use('/api', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;

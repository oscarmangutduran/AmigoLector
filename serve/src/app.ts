import express, { Express } from 'express';
import cors from 'cors';
import healthRoutes from './routes/health.routes';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler';

const app: Express = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

app.use('/health', healthRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;

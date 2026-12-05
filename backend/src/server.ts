import express from 'express';
import { sessionMiddleware } from './config/session.js';
import authRoutes from './routes/auth.routes.js';
import movieRoutes from './routes/movie.routes.js';
import cors from 'cors';
import path from 'path'
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger.js';

const app = express();

app.use(
  cors({
    origin: 'http://localhost:5174',
    credentials: true,
  }),
);

const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());
app.use(sessionMiddleware);

app.use('/auth', authRoutes);
app.use('/movies', movieRoutes);
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get('/', (_req, res) => {
  res.json({
    message: 'Movie Collection API is running',
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

import cors from 'cors';
import express from 'express';
import session from 'express-session';
import passport, { configurePassport } from './auth.mjs';
import { initializeDatabase } from './db/init.mjs';
import coursesRoutes from './routes/courses-routes.mjs';
import sessionsRoutes from './routes/sessions-routes.mjs';
import studyPlanRoutes from './routes/study-plan-routes.mjs';
import { sendError } from './middleware/errors.mjs';

const PORT = 3001;
const HOST = '127.0.0.1';
const CLIENT_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];

await initializeDatabase();
configurePassport();

const app = express();

app.use(express.json());
app.use(cors({
  origin: CLIENT_ORIGINS,
  credentials: true,
}));
app.use(session({
  secret: process.env.SESSION_SECRET || 'study-plan-dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
  },
}));
app.use(passport.authenticate('session'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});
app.use('/api/courses', coursesRoutes);
app.use('/api/sessions', sessionsRoutes);
app.use('/api/study-plan', studyPlanRoutes);
app.use(sendError);

app.listen(PORT, HOST, () => {
  console.log(`Server listening at http://${HOST}:${PORT}`);
});

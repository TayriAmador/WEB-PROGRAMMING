import 'dotenv/config';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;
const sessionSecret = process.env.SESSION_SECRET;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

if (!sessionSecret) {
  throw new Error('SESSION_SECRET is not defined');
}
//Conectando el sistema de sesiones con PostreSQL
const PgSession = connectPgSimple(session);

const sessionPool = new Pool({
  connectionString,
});

const sessionStore = new PgSession({
  pool: sessionPool,
  schemaName: 'sessions',
  createTableIfMissing: true,
});

export const sessionMiddleware = session({
  store: sessionStore,
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  name: 'movie_collection.sid',
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'true',
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24,
  },
});

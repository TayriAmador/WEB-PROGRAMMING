# MoviesBox

A full-stack web application for managing a personal movie collection. Users can register, log in, and manage their own watched movies and watchlist through a responsive interface.

## Features

- User registration and authentication.
- Secure password hashing with bcrypt.
- Persistent sessions stored in PostgreSQL.
- Create, read, update and delete movies.
- Poster image uploads with Multer.
- User-specific movie collections (watched and watchlist).
- Search movies by title or director.
- Filter by genre and watched status.
- Sort and paginate movie results.
- Movie detail pages.
- Interactive API documentation with Swagger UI.
- Form validation and error handling.
- Responsive user interface.

## Technologies

### Frontend
- React
- TypeScript
- Vite
- React Router
- CSS

### Backend
- Node.js
- Express
- TypeScript
- Prisma ORM
- PostgreSQL
- bcrypt
- express-session
- connect-pg-simple
- Multer
- swagger-ui-express

### Development, testing and CI
- ESLint
- Prettier
- Vitest
- Docker
- Docker Compose
- GitHub Actions

## Project structure

```text
WEB-PROGRAMMING/
├── .github/
│   └── workflows/
│       └── ci.yml
├── backend/
│   ├── docker/
│   │   └── init/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── move-session-schema.sql
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   └── server.ts
│   ├── tests/
│   ├── Dockerfile
│   ├── prisma.config.ts
│   └── vitest.config.ts
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── Dockerfile
│   ├── nginx.conf
│   └── vite.config.ts
├── docker-compose.yml
└── README.md
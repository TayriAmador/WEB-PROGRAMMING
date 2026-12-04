# Movie Collection

A full-stack web application for managing a personal movie collection. Users can register, log in, and manage their own movies through a responsive interface.

## Features

- User registration and authentication.
- Secure password hashing with bcrypt.
- Persistent sessions stored in PostgreSQL.
- Create, read, update and delete movies.
- User-specific movie collections.
- Search movies by title or director.
- Filter by genre and watched status.
- Sort and paginate movie results.
- Movie detail pages.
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

### Development and testing
- ESLint
- Prettier
- Vitest
- Docker
- Docker Compose

## Project structure

```text
web-crud-project/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── types/
│   ├── tests/
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── pages/
│   │   └── services/
│   ├── Dockerfile
│   └── nginx.conf
├── docker-compose.yml
└── README.md
```

## Requirements

To run the project locally:

- Node.js 22 or later
- npm
- PostgreSQL 16 or Docker

To run the entire application with Docker:

- Docker
- Docker Compose

## Environment variables

Create a `.env` file in the project root:

```dotenv
POSTGRES_USER=your_user
POSTGRES_PASSWORD=your_password
POSTGRES_DB=movie_collection
SESSION_SECRET=your_long_random_secret
```

For local backend development, configure `backend/.env` with:

```dotenv
DATABASE_URL=postgresql://your_user:your_password@localhost:5432/movie_collection?schema=public
SESSION_SECRET=your_long_random_secret
PORT=3000
```

Do not commit `.env` files or real credentials.

## Running with Docker

From the project root:

```bash
docker compose up --build
```

The application will be available at:

- Frontend: http://localhost:5174
- Backend: http://localhost:3000
- PostgreSQL: localhost:5432

To stop the containers:

```bash
docker compose down
```

To stop containers and remove the database volume:

```bash
docker compose down -v
```

**Warning:** the second command permanently deletes the PostgreSQL data stored in the Docker volume.

## Running locally

### 1. Start PostgreSQL

Make sure PostgreSQL is running and that the database and `sessions` schema exist.

### 2. Start the backend

```bash
cd backend
npm install
npx prisma migrate dev
npx prisma generate
npm run dev
```

The API runs at http://localhost:3000.

### 3. Start the frontend

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at the Vite development URL, configured in the project.

## API endpoints

All movie endpoints require authentication.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a user |
| POST | `/auth/login` | Log in |
| POST | `/auth/logout` | Log out |
| GET | `/auth/session` | Get the current session |

### Movies

| Method | Endpoint | Description |
|---|---|---|
| GET | `/movies` | List movies |
| GET | `/movies/:id` | Get movie details |
| POST | `/movies` | Create a movie |
| PUT | `/movies/:id` | Update a movie |
| DELETE | `/movies/:id` | Delete a movie |

The movie listing supports query parameters for search, genre, watched status, pagination and sorting.

Example:

```text
GET /movies?search=matrix&page=1&limit=6&sortBy=title&order=asc
```

## Testing

Run backend tests:

```bash
cd backend
npm test
```

Run tests with coverage:

```bash
npm run test:coverage
```

Build the backend:

```bash
npm run build
```

## Code quality

Run ESLint:

```bash
npm run lint
```

Automatically fix ESLint issues:

```bash
npm run lint:fix
```

Format files with Prettier:

```bash
npm run format
```

Check formatting without modifying files:

```bash
npm run format:check
```

Run these commands from the `backend` and `frontend` directories as appropriate.

## Security

- Passwords are hashed using bcrypt.
- Authentication uses server-side sessions.
- Session cookies are configured as HTTP-only.
- Movie operations are restricted to the authenticated owner.
- Sensitive configuration is stored in environment variables.
- The backend validates incoming data before processing requests.

## License

This project was developed for educational purposes.
export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'MoviesBox API',
    version: '1.0.0',
    description: 'REST API for managing a personal movie collection with session authentication and poster uploads.',
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Local server',
    },
  ],
  tags: [
    { name: 'Auth', description: 'User registration, login, and session management' },
    { name: 'Movies', description: 'CRUD operations for movies' },
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'connect.sid',
      },
    },
    schemas: {
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'Tayri' },
          email: { type: 'string', format: 'email', example: 'tayri@example.com' },
        },
      },
      Movie: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          title: { type: 'string', example: 'Interstellar' },
          director: { type: 'string', example: 'Christopher Nolan' },
          releaseYear: { type: 'integer', example: 2014 },
          genre: { type: 'string', example: 'Sci-Fi' },
          description: { type: 'string', nullable: true, example: 'A team of explorers travel through a wormhole.' },
          watched: { type: 'boolean', example: true },
          rating: { type: 'number', nullable: true, example: 9.5 },
          imageUrl: { type: 'string', nullable: true, example: '/uploads/1733300000000-poster.jpg' },
          createdAt: { type: 'string', format: 'date-time' },
          userID: { type: 'integer', example: 1 },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          message: { type: 'string', example: 'Authentication required' },
        },
      },
    },
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Tayri' },
                  email: { type: 'string', format: 'email', example: 'tayri@example.com' },
                  password: { type: 'string', minLength: 8, example: 'password123' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'User registered and session created' },
          400: { description: 'Invalid input' },
          409: { description: 'Email already registered' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in with email and password',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'tayri@example.com' },
                  password: { type: 'string', example: 'password123' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Login successful (sets session cookie)' },
          401: { description: 'Invalid credentials' },
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Log out current user',
        security: [{ cookieAuth: [] }],
        responses: {
          200: { description: 'Logged out successfully' },
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get currently authenticated user',
        security: [{ cookieAuth: [] }],
        responses: {
          200: {
            description: 'Current user data',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { user: { $ref: '#/components/schemas/User' } },
                },
              },
            },
          },
          401: { description: 'Not authenticated' },
        },
      },
    },
    '/movies': {
      get: {
        tags: ['Movies'],
        summary: 'List movies for the authenticated user',
        security: [{ cookieAuth: [] }],
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Search by title or director' },
          { name: 'genre', in: 'query', schema: { type: 'string' }, description: 'Filter by genre' },
          { name: 'watched', in: 'query', schema: { type: 'boolean' }, description: 'Filter by watched status' },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 6, maximum: 50 } },
          { name: 'sortBy', in: 'query', schema: { type: 'string', enum: ['title', 'releaseYear', 'createdAt'] } },
          { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } },
        ],
        responses: {
          200: { description: 'Paginated list of movies' },
          401: { description: 'Authentication required' },
        },
      },
      post: {
        tags: ['Movies'],
        summary: 'Create a new movie (supports poster upload)',
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['title', 'director', 'releaseYear', 'genre'],
                properties: {
                  title: { type: 'string', example: 'Interstellar' },
                  director: { type: 'string', example: 'Christopher Nolan' },
                  releaseYear: { type: 'integer', example: 2014 },
                  genre: { type: 'string', example: 'Sci-Fi' },
                  description: { type: 'string', example: 'A science fiction epic.' },
                  watched: { type: 'boolean', example: true },
                  rating: { type: 'number', minimum: 0, maximum: 10, example: 9.5 },
                  image: { type: 'string', format: 'binary', description: 'Optional poster (JPG, PNG, WebP)' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Movie created' },
          400: { description: 'Invalid or missing movie data' },
          401: { description: 'Authentication required' },
        },
      },
    },
    '/movies/{id}': {
      get: {
        tags: ['Movies'],
        summary: 'Get a single movie by ID',
        security: [{ cookieAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Movie found' },
          400: { description: 'Invalid movie ID' },
          404: { description: 'Movie not found' },
        },
      },
      put: {
        tags: ['Movies'],
        summary: 'Update a movie by ID (supports poster upload)',
        security: [{ cookieAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['title', 'director', 'releaseYear', 'genre'],
                properties: {
                  title: { type: 'string' },
                  director: { type: 'string' },
                  releaseYear: { type: 'integer' },
                  genre: { type: 'string' },
                  description: { type: 'string' },
                  watched: { type: 'boolean' },
                  rating: { type: 'number', minimum: 0, maximum: 10 },
                  image: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Movie updated' },
          400: { description: 'Invalid movie data or ID' },
          404: { description: 'Movie not found' },
        },
      },
      delete: {
        tags: ['Movies'],
        summary: 'Delete a movie by ID',
        security: [{ cookieAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Movie deleted' },
          404: { description: 'Movie not found' },
        },
      },
    },
  },
};
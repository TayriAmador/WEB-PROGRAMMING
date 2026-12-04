import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';

const { getUserMovies, getMovieById, createMovie, updateMovie, deleteMovie } = vi.hoisted(() => ({
  getUserMovies: vi.fn(),
  getMovieById: vi.fn(),
  createMovie: vi.fn(),
  updateMovie: vi.fn(),
  deleteMovie: vi.fn(),
}));

vi.mock('../src/services/movie.service.js', () => ({
  getUserMovies,
  getMovieById,
  createMovie,
  updateMovie,
  deleteMovie,
}));

import {
  getMovies,
  getMovie,
  addMovie,
  editMovie,
  removeMovie,
} from '../src/controllers/movie.controller.js';

function makeRequest(data: Record<string, unknown> = {}) {
  return {
    body: {},
    params: {},
    query: {},
    session: {
      userId: 7,
    },
    ...data,
  } as unknown as Request;
}

function makeResponse() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
}

const validMovieInput = {
  title: 'Interstellar',
  director: 'Christopher Nolan',
  releaseYear: 2014,
  genre: 'Sci-Fi',
};

describe('Movie controller', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getMovies', () => {
    it("returns the user's movies", async () => {
      const result = {
        movies: [{ id: 1, title: 'Interstellar', userID: 7 }],
        pagination: {
          page: 1,
          limit: 6,
          total: 1,
          totalPages: 1,
        },
      };

      getUserMovies.mockResolvedValue(result);

      const req = makeRequest({
        query: {},
      });

      const res = makeResponse();

      await getMovies(req, res as unknown as Response);

      expect(getUserMovies).toHaveBeenCalledWith(7, {
        page: 1,
        limit: 6,
        sortBy: 'createdAt',
        order: 'desc',
      });

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(result);
    });

    it('passes filters to the service', async () => {
      getUserMovies.mockResolvedValue({
        movies: [],
        pagination: {
          page: 2,
          limit: 5,
          total: 0,
          totalPages: 0,
        },
      });

      const req = makeRequest({
        query: {
          search: ' space ',
          genre: 'Sci-Fi',
          watched: 'true',
          page: '2',
          limit: '5',
          sortBy: 'title',
          order: 'asc',
        },
      });

      const res = makeResponse();

      await getMovies(req, res as unknown as Response);

      expect(getUserMovies).toHaveBeenCalledWith(7, {
        search: 'space',
        genre: 'Sci-Fi',
        watched: true,
        page: 2,
        limit: 5,
        sortBy: 'title',
        order: 'asc',
      });

      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('returns 401 when the user is not authenticated', async () => {
      const req = makeRequest({
        session: {},
      });

      const res = makeResponse();

      await getMovies(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(getUserMovies).not.toHaveBeenCalled();
    });

    it('rejects searches longer than 100 characters', async () => {
      const req = makeRequest({
        query: {
          search: 'a'.repeat(101),
        },
      });

      const res = makeResponse();

      await getMovies(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(getUserMovies).not.toHaveBeenCalled();
    });

    it.each(['0', '-1', '1.5', 'abc'])('rejects invalid page value %s', async (page) => {
      const req = makeRequest({
        query: { page },
      });

      const res = makeResponse();

      await getMovies(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Invalid page',
      });
    });

    it.each(['0', '-1', '51', '1.5', 'abc'])('rejects invalid limit value %s', async (limit) => {
      const req = makeRequest({
        query: { limit },
      });

      const res = makeResponse();

      await getMovies(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Invalid limit',
      });
    });

    it('rejects invalid watched filters', async () => {
      const req = makeRequest({
        query: { watched: 'yes' },
      });

      const res = makeResponse();

      await getMovies(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(getUserMovies).not.toHaveBeenCalled();
    });

    it('rejects invalid sort fields', async () => {
      const req = makeRequest({
        query: { sortBy: 'password' },
      });

      const res = makeResponse();

      await getMovies(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Invalid sort field',
      });
    });

    it('rejects invalid sort orders', async () => {
      const req = makeRequest({
        query: { order: 'random' },
      });

      const res = makeResponse();

      await getMovies(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Invalid sort order',
      });
    });

    it('returns 500 when the service fails', async () => {
      getUserMovies.mockRejectedValue(new Error('Database error'));

      const req = makeRequest();
      const res = makeResponse();

      await getMovies(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('getMovie', () => {
    it('returns a movie belonging to the user', async () => {
      const movie = {
        id: 3,
        title: 'Interstellar',
        userID: 7,
      };

      getMovieById.mockResolvedValue(movie);

      const req = makeRequest({
        params: { id: '3' },
      });

      const res = makeResponse();

      await getMovie(req, res as unknown as Response);

      expect(getMovieById).toHaveBeenCalledWith(7, 3);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ movie });
    });

    it('returns 401 when the user is not authenticated', async () => {
      const req = makeRequest({
        session: {},
        params: { id: '3' },
      });

      const res = makeResponse();

      await getMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(getMovieById).not.toHaveBeenCalled();
    });

    it.each(['abc', '0', '-1', '1.5'])('rejects invalid movie ID %s', async (id) => {
      const req = makeRequest({
        params: { id },
      });

      const res = makeResponse();

      await getMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(getMovieById).not.toHaveBeenCalled();
    });

    it('returns 404 when the movie does not exist or belongs to another user', async () => {
      getMovieById.mockResolvedValue(null);

      const req = makeRequest({
        params: { id: '3' },
      });

      const res = makeResponse();

      await getMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Movie not found',
      });
    });

    it('returns 500 when the service fails', async () => {
      getMovieById.mockRejectedValue(new Error('Database error'));

      const req = makeRequest({
        params: { id: '3' },
      });

      const res = makeResponse();

      await getMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('addMovie', () => {
    it('creates a movie for the authenticated user', async () => {
      const movie = {
        id: 1,
        ...validMovieInput,
        userID: 7,
      };

      createMovie.mockResolvedValue(movie);

      const req = makeRequest({
        body: {
          ...validMovieInput,
          description: 'A science fiction film',
          watched: true,
          rating: 9,
          userID: 999,
          id: 999,
        },
      });

      const res = makeResponse();

      await addMovie(req, res as unknown as Response);

      expect(createMovie).toHaveBeenCalledWith(7, {
        ...validMovieInput,
        description: 'A science fiction film',
        watched: true,
        rating: 9,
      });

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({ movie });
    });

    it('returns 401 when the user is not authenticated', async () => {
      const req = makeRequest({
        session: {},
        body: validMovieInput,
      });

      const res = makeResponse();

      await addMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(createMovie).not.toHaveBeenCalled();
    });

    it('rejects missing or invalid required fields', async () => {
      const req = makeRequest({
        body: {
          ...validMovieInput,
          title: ' ',
        },
      });

      const res = makeResponse();

      await addMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(createMovie).not.toHaveBeenCalled();
    });

    it('rejects a non-integer release year', async () => {
      const req = makeRequest({
        body: {
          ...validMovieInput,
          releaseYear: 2014.5,
        },
      });

      const res = makeResponse();

      await addMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(createMovie).not.toHaveBeenCalled();
    });

    it('rejects invalid optional fields', async () => {
      const req = makeRequest({
        body: {
          ...validMovieInput,
          watched: 'yes',
        },
      });

      const res = makeResponse();

      await addMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(createMovie).not.toHaveBeenCalled();
    });

    it('rejects a non-finite rating', async () => {
      const req = makeRequest({
        body: {
          ...validMovieInput,
          rating: Number.NaN,
        },
      });

      const res = makeResponse();

      await addMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(createMovie).not.toHaveBeenCalled();
    });

    it('returns 500 when movie creation fails', async () => {
      createMovie.mockRejectedValue(new Error('Database error'));

      const req = makeRequest({
        body: validMovieInput,
      });

      const res = makeResponse();

      await addMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('editMovie', () => {
    it('updates a movie belonging to the authenticated user', async () => {
      const movie = {
        id: 3,
        ...validMovieInput,
        userID: 7,
      };

      updateMovie.mockResolvedValue(movie);

      const req = makeRequest({
        params: { id: '3' },
        body: {
          ...validMovieInput,
          watched: true,
          rating: 8.5,
        },
      });

      const res = makeResponse();

      await editMovie(req, res as unknown as Response);

      expect(updateMovie).toHaveBeenCalledWith(7, 3, {
        ...validMovieInput,
        watched: true,
        rating: 8.5,
      });

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ movie });
    });

    it('returns 401 when the user is not authenticated', async () => {
      const req = makeRequest({
        session: {},
        params: { id: '3' },
        body: validMovieInput,
      });

      const res = makeResponse();

      await editMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(updateMovie).not.toHaveBeenCalled();
    });

    it('rejects an invalid movie ID', async () => {
      const req = makeRequest({
        params: { id: 'abc' },
        body: validMovieInput,
      });

      const res = makeResponse();

      await editMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(updateMovie).not.toHaveBeenCalled();
    });

    it('rejects invalid movie data', async () => {
      const req = makeRequest({
        params: { id: '3' },
        body: {
          ...validMovieInput,
          director: '',
        },
      });

      const res = makeResponse();

      await editMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(updateMovie).not.toHaveBeenCalled();
    });

    it('returns 404 when the movie does not belong to the user', async () => {
      updateMovie.mockResolvedValue(null);

      const req = makeRequest({
        params: { id: '3' },
        body: validMovieInput,
      });

      const res = makeResponse();

      await editMovie(req, res as unknown as Response);

      expect(updateMovie).toHaveBeenCalledWith(7, 3, validMovieInput);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('returns 500 when the update fails', async () => {
      updateMovie.mockRejectedValue(new Error('Database error'));

      const req = makeRequest({
        params: { id: '3' },
        body: validMovieInput,
      });

      const res = makeResponse();

      await editMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('removeMovie', () => {
    it('deletes a movie belonging to the authenticated user', async () => {
      deleteMovie.mockResolvedValue(true);

      const req = makeRequest({
        params: { id: '3' },
      });

      const res = makeResponse();

      await removeMovie(req, res as unknown as Response);

      expect(deleteMovie).toHaveBeenCalledWith(7, 3);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Movie deleted successfully',
      });
    });

    it('returns 401 when the user is not authenticated', async () => {
      const req = makeRequest({
        session: {},
        params: { id: '3' },
      });

      const res = makeResponse();

      await removeMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(deleteMovie).not.toHaveBeenCalled();
    });

    it('rejects an invalid movie ID', async () => {
      const req = makeRequest({
        params: { id: 'abc' },
      });

      const res = makeResponse();

      await removeMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(deleteMovie).not.toHaveBeenCalled();
    });

    it('returns 404 when the movie does not belong to the user', async () => {
      deleteMovie.mockResolvedValue(false);

      const req = makeRequest({
        params: { id: '3' },
      });

      const res = makeResponse();

      await removeMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('returns 500 when deletion fails', async () => {
      deleteMovie.mockRejectedValue(new Error('Database error'));

      const req = makeRequest({
        params: { id: '3' },
      });

      const res = makeResponse();

      await removeMovie(req, res as unknown as Response);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });
});

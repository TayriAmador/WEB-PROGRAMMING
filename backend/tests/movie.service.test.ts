import { beforeEach, describe, expect, it, vi } from 'vitest';

const { findMany, count, create, updateMany, deleteMany, findFirst } = vi.hoisted(() => ({
  findMany: vi.fn(),
  count: vi.fn(),
  create: vi.fn(),
  updateMany: vi.fn(),
  deleteMany: vi.fn(),
  findFirst: vi.fn(),
}));

vi.mock('../src/config/database.js', () => ({
  prisma: {
    movie: {
      findMany,
      count,
      create,
      updateMany,
      deleteMany,
      findFirst,
    },
  },
}));

import {
  getUserMovies,
  createMovie,
  updateMovie,
  deleteMovie,
  getMovieById,
} from '../src/services/movie.service.js';

describe('Movie service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getUserMovies', () => {
    it("returns only the user's movies with pagination", async () => {
      const movies = [
        { id: 1, title: 'Inception', userID: 7 },
        { id: 2, title: 'Interstellar', userID: 7 },
      ];

      findMany.mockResolvedValue(movies);
      count.mockResolvedValue(2);

      const result = await getUserMovies(7, {
        page: 1,
        limit: 6,
      });

      expect(findMany).toHaveBeenCalledWith({
        where: { userID: 7 },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 6,
      });

      expect(count).toHaveBeenCalledWith({
        where: { userID: 7 },
      });

      expect(result).toEqual({
        movies,
        pagination: {
          page: 1,
          limit: 6,
          total: 2,
          totalPages: 1,
        },
      });
    });

    it('applies search, genre and watched filters', async () => {
      findMany.mockResolvedValue([]);
      count.mockResolvedValue(0);

      await getUserMovies(7, {
        search: 'space',
        genre: 'Sci-Fi',
        watched: true,
        page: 2,
        limit: 5,
        sortBy: 'title',
        order: 'asc',
      });

      expect(findMany).toHaveBeenCalledWith({
        where: {
          userID: 7,
          OR: [
            {
              title: {
                contains: 'space',
                mode: 'insensitive',
              },
            },
            {
              director: {
                contains: 'space',
                mode: 'insensitive',
              },
            },
          ],
          genre: {
            contains: 'Sci-Fi',
            mode: 'insensitive',
          },
          watched: true,
        },
        orderBy: { title: 'asc' },
        skip: 5,
        take: 5,
      });
    });
  });

  describe('createMovie', () => {
    it('creates a movie associated with the authenticated user', async () => {
      const movie = {
        id: 1,
        title: 'Inception',
        userID: 7,
      };

      create.mockResolvedValue(movie);

      const result = await createMovie(7, {
        title: 'Inception',
        director: 'Christopher Nolan',
        releaseYear: 2010,
        genre: 'Sci-Fi',
      });

      expect(create).toHaveBeenCalledWith({
        data: {
          title: 'Inception',
          director: 'Christopher Nolan',
          releaseYear: 2010,
          genre: 'Sci-Fi',
          userID: 7,
        },
      });

      expect(result).toEqual(movie);
    });
  });

  describe('getMovieById', () => {
    it('searches for a movie belonging to the user', async () => {
      const movie = { id: 3, title: 'Interstellar', userID: 7 };
      findFirst.mockResolvedValue(movie);

      const result = await getMovieById(7, 3);

      expect(findFirst).toHaveBeenCalledWith({
        where: {
          id: 3,
          userID: 7,
        },
      });

      expect(result).toEqual(movie);
    });

    it('returns null when the movie does not belong to the user', async () => {
      findFirst.mockResolvedValue(null);

      const result = await getMovieById(8, 3);

      expect(result).toBeNull();
      expect(findFirst).toHaveBeenCalledWith({
        where: {
          id: 3,
          userID: 8,
        },
      });
    });
  });

  describe('updateMovie', () => {
    it('updates a movie belonging to the user', async () => {
      updateMany.mockResolvedValue({ count: 1 });

      const updatedMovie = {
        id: 3,
        title: 'Interstellar',
        userID: 7,
      };

      findFirst.mockResolvedValue(updatedMovie);

      const result = await updateMovie(7, 3, {
        title: 'Interstellar',
        director: 'Christopher Nolan',
        releaseYear: 2014,
        genre: 'Sci-Fi',
      });

      expect(updateMany).toHaveBeenCalledWith({
        where: {
          id: 3,
          userID: 7,
        },
        data: {
          title: 'Interstellar',
          director: 'Christopher Nolan',
          releaseYear: 2014,
          genre: 'Sci-Fi',
          description: null,
          watched: false,
          rating: null,
        },
      });

      expect(result).toEqual(updatedMovie);
    });

    it('returns null when no movie belongs to the user', async () => {
      updateMany.mockResolvedValue({ count: 0 });

      const result = await updateMovie(8, 3, {
        title: 'Interstellar',
        director: 'Christopher Nolan',
        releaseYear: 2014,
        genre: 'Sci-Fi',
      });

      expect(result).toBeNull();
      expect(findFirst).not.toHaveBeenCalled();
    });
  });

  describe('deleteMovie', () => {
    it('deletes a movie belonging to the user', async () => {
      deleteMany.mockResolvedValue({ count: 1 });

      const result = await deleteMovie(7, 3);

      expect(deleteMany).toHaveBeenCalledWith({
        where: {
          id: 3,
          userID: 7,
        },
      });

      expect(result).toBe(true);
    });

    it('returns false when the movie does not belong to the user', async () => {
      deleteMany.mockResolvedValue({ count: 0 });

      const result = await deleteMovie(8, 3);

      expect(result).toBe(false);
    });
  });
});

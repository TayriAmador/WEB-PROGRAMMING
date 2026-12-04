import type { Request, Response } from 'express';
import {
  getUserMovies,
  getMovieById,
  createMovie,
  updateMovie as updateMovieService,
  deleteMovie,
} from '../services/movie.service.js';

export async function getMovies(req: Request, res: Response) {
  try {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;

    const genre = typeof req.query.genre === 'string' ? req.query.genre.trim() : undefined;

    const watchedQuery = typeof req.query.watched === 'string' ? req.query.watched : undefined;

    const pageQuery = typeof req.query.page === 'string' ? Number(req.query.page) : 1;

    const limitQuery = typeof req.query.limit === 'string' ? Number(req.query.limit) : 6;

    const sortByQuery = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'createdAt';

    const orderQuery = typeof req.query.order === 'string' ? req.query.order : 'desc';

    if (search && search.length > 100) {
      return res.status(400).json({
        message: 'Search must not exceed 100 characters',
      });
    }

    if (!Number.isInteger(pageQuery) || pageQuery < 1) {
      return res.status(400).json({ message: 'Invalid page' });
    }

    if (!Number.isInteger(limitQuery) || limitQuery < 1 || limitQuery > 50) {
      return res.status(400).json({ message: 'Invalid limit' });
    }

    if (watchedQuery !== undefined && watchedQuery !== 'true' && watchedQuery !== 'false') {
      return res.status(400).json({ message: 'Invalid watched filter' });
    }

    if (!['title', 'releaseYear', 'createdAt'].includes(sortByQuery)) {
      return res.status(400).json({ message: 'Invalid sort field' });
    }

    if (orderQuery !== 'asc' && orderQuery !== 'desc') {
      return res.status(400).json({ message: 'Invalid sort order' });
    }

    const result = await getUserMovies(userId, {
      ...(search && { search }),
      ...(genre && { genre }),
      ...(watchedQuery !== undefined && {
        watched: watchedQuery === 'true',
      }),
      page: pageQuery,
      limit: limitQuery,
      sortBy: sortByQuery as 'title' | 'releaseYear' | 'createdAt',
      order: orderQuery,
    });

    return res.status(200).json(result);
  } catch (error) {
    console.error('Get movies error:', error);

    return res.status(500).json({
      message: 'Internal server error',
    });
  }
}

// GET /movies/:id
export async function getMovie(req: Request, res: Response) {
  try {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    const movieId = Number(req.params.id);

    if (!Number.isInteger(movieId) || movieId <= 0) {
      return res.status(400).json({
        message: 'Invalid movie ID',
      });
    }

    const movie = await getMovieById(userId, movieId);

    if (!movie) {
      return res.status(404).json({
        message: 'Movie not found',
      });
    }

    return res.status(200).json({ movie });
  } catch (error) {
    console.error('Get movie error:', error);

    return res.status(500).json({
      message: 'Internal server error',
    });
  }
}

// POST /movies
export async function addMovie(req: Request, res: Response) {
  try {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }
console.log('BODY:', req.body, 'FILE:', req.file, 'CONTENT-TYPE:', req.headers['content-type']);
    const { title, director, releaseYear, genre, description, watched, rating } = req.body ?? {};

    const parsedYear = Number(releaseYear);
    const parsedRating =
      rating !== undefined && rating !== '' ? Number(rating) : undefined;
    const parsedWatched =
      watched === true || watched === 'true'
        ? true
        : watched === false || watched === 'false'
          ? false
          : undefined;

    if (
      typeof title !== 'string' ||
      typeof director !== 'string' ||
      !Number.isInteger(parsedYear) ||
      typeof genre !== 'string' ||
      !title.trim() ||
      !director.trim() ||
      !genre.trim()
    ) {
      return res.status(400).json({ message: 'Invalid or missing movie data' });
    }

    if (
      (description !== undefined && typeof description !== 'string') ||
      (watched !== undefined && parsedWatched === undefined) ||
      (parsedRating !== undefined && !Number.isFinite(parsedRating))
    ) {
      return res.status(400).json({ message: 'Invalid optional movie data' });
    }

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : undefined;

    const movie = await createMovie(userId, {
      title: title.trim(),
      director: director.trim(),
      releaseYear: parsedYear,
      genre: genre.trim(),
      ...(description !== undefined ? { description } : {}),
      ...(parsedWatched !== undefined ? { watched: parsedWatched } : {}),
      ...(parsedRating !== undefined ? { rating: parsedRating } : {}),
      ...(imageUrl !== undefined ? { imageUrl } : {}),
    });

    return res.status(201).json({ movie });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// PUT /movies/:id
export async function editMovie(req: Request, res: Response) {
  try {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const movieId = Number(req.params.id);

    if (!Number.isInteger(movieId) || movieId <= 0) {
      return res.status(400).json({ message: 'Invalid movie ID' });
    }

    const { title, director, releaseYear, genre, description, watched, rating } = req.body ?? {};

    const parsedYear = Number(releaseYear);
    const parsedRating =
      rating !== undefined && rating !== '' ? Number(rating) : undefined;
    const parsedWatched =
      watched === true || watched === 'true'
        ? true
        : watched === false || watched === 'false'
          ? false
          : undefined;

    if (
      typeof title !== 'string' ||
      typeof director !== 'string' ||
      !Number.isInteger(parsedYear) ||
      typeof genre !== 'string' ||
      !title.trim() ||
      !director.trim() ||
      !genre.trim()
    ) {
      return res.status(400).json({ message: 'Invalid or missing movie data' });
    }

    if (
      (description !== undefined && typeof description !== 'string') ||
      (watched !== undefined && parsedWatched === undefined) ||
      (parsedRating !== undefined && !Number.isFinite(parsedRating))
    ) {
      return res.status(400).json({ message: 'Invalid optional movie data' });
    }

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : undefined;

    const movie = await updateMovieService(userId, movieId, {
      title: title.trim(),
      director: director.trim(),
      releaseYear: parsedYear,
      genre: genre.trim(),
      ...(description !== undefined ? { description } : {}),
      ...(parsedWatched !== undefined ? { watched: parsedWatched } : {}),
      ...(parsedRating !== undefined ? { rating: parsedRating } : {}),
      ...(imageUrl !== undefined ? { imageUrl } : {}),
    });

    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    return res.status(200).json({ movie });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// DELETE /movies/:id
export async function removeMovie(req: Request, res: Response) {
  try {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    const movieId = Number(req.params.id);

    if (!Number.isInteger(movieId) || movieId <= 0) {
      return res.status(400).json({
        message: 'Invalid movie ID',
      });
    }

    const deleted = await deleteMovie(userId, movieId);

    if (!deleted) {
      return res.status(404).json({
        message: 'Movie not found',
      });
    }

    return res.status(200).json({
      message: 'Movie deleted successfully',
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: 'Internal server error',
    });
  }
}

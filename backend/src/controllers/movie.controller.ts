import type { Request, Response } from "express";
import { getUserMovies, createMovie, updateMovie as updateMovieService, deleteMovie } from "../services/movie.service.js";

// GET /movies
export async function getMovies(req: Request, res: Response) {
  try {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required"
      });
    }

    const movies = await getUserMovies(userId);

    return res.status(200).json({ movies });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal server error"
    });
  }
}

// POST /movies
export async function addMovie(req: Request, res: Response) {
  try {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required"
      });
    }

    const {
      title,
      director,
      releaseYear,
      genre,
      description,
      watched,
      rating
    } = req.body ?? {};

    // Validate required fields
    if (
      typeof title !== "string" ||
      typeof director !== "string" ||
      typeof releaseYear !== "number" ||
      !Number.isInteger(releaseYear) ||
      typeof genre !== "string" ||
      !title.trim() ||
      !director.trim() ||
      !genre.trim()
    ) {
      return res.status(400).json({
        message: "Invalid or missing movie data"
      });
    }

    // Validate optional fields
    if (
      (description !== undefined && typeof description !== "string") ||
      (watched !== undefined && typeof watched !== "boolean") ||
      (rating !== undefined &&
        (typeof rating !== "number" || !Number.isFinite(rating)))
    ) {
      return res.status(400).json({
        message: "Invalid optional movie data"
      });
    }

    const movie = await createMovie(userId, {
      title: title.trim(),
      director: director.trim(),
      releaseYear,
      genre: genre.trim(),
      ...(description !== undefined ? { description } : {}),
      ...(watched !== undefined ? { watched } : {}),
      ...(rating !== undefined ? { rating } : {})
    });

    return res.status(201).json({ movie });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal server error"
    });
  }
}

// PUT /movies/:id
export async function editMovie(req: Request, res: Response) {
  try {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required"
      });
    }

    const movieId = Number(req.params.id);

    if (!Number.isInteger(movieId) || movieId <= 0) {
      return res.status(400).json({
        message: "Invalid movie ID"
      });
    }

    const {
      title,
      director,
      releaseYear,
      genre,
      description,
      watched,
      rating
    } = req.body ?? {};

    // Validate required fields
    if (
      typeof title !== "string" ||
      typeof director !== "string" ||
      typeof releaseYear !== "number" ||
      !Number.isInteger(releaseYear) ||
      typeof genre !== "string" ||
      !title.trim() ||
      !director.trim() ||
      !genre.trim()
    ) {
      return res.status(400).json({
        message: "Invalid or missing movie data"
      });
    }

    // Validate optional fields
    if (
      (description !== undefined && typeof description !== "string") ||
      (watched !== undefined && typeof watched !== "boolean") ||
      (rating !== undefined &&
        (typeof rating !== "number" || !Number.isFinite(rating)))
    ) {
      return res.status(400).json({
        message: "Invalid optional movie data"
      });
    }

    const movie = await updateMovieService(userId, movieId, {
      title: title.trim(),
      director: director.trim(),
      releaseYear,
      genre: genre.trim(),
      ...(description !== undefined ? { description } : {}),
      ...(watched !== undefined ? { watched } : {}),
      ...(rating !== undefined ? { rating } : {})
    });

    if (!movie) {
      return res.status(404).json({
        message: "Movie not found"
      });
    }

    return res.status(200).json({ movie });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Internal server error"
    });
  }
}

// DELETE /movies/:id
export async function removeMovie(req: Request, res: Response) {
  try {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required"
      });
    }

    const movieId = Number(req.params.id);

    if (!Number.isInteger(movieId) || movieId <= 0) {
      return res.status(400).json({
        message: "Invalid movie ID"
      });
    }

    const deleted = await deleteMovie(userId, movieId);

    if (!deleted) {
      return res.status(404).json({
        message: "Movie not found"
      });
    }

    return res.status(200).json({
      message: "Movie deleted successfully"
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Internal server error"
    });
  }
}

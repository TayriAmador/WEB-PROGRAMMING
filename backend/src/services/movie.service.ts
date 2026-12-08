import { prisma } from '../config/database.js';
import { Prisma } from '../generated/prisma/client.js';

interface CreateMovieInput {
  title: string;
  director: string;
  releaseYear: number;
  genre: string;
  description?: string;
  watched?: boolean;
  rating?: number;
  imageUrl?: string;
}

export interface GetMoviesOptions {
  search?: string;
  genre?: string;
  watched?: boolean;
  page?: number;
  limit?: number;
  sortBy?: 'title' | 'releaseYear' | 'createdAt';
  order?: 'asc' | 'desc';
}

function buildMovieFilters(userId: number, options: GetMoviesOptions): Prisma.MovieWhereInput {
  const { search, genre, watched } = options;

  return {
    userID: userId,
    ...(search && {
      OR: [
        { title: { contains: search, mode: 'insensitive' } },
        { director: { contains: search, mode: 'insensitive' } },
      ],
    }),
    ...(genre && { genre: { contains: genre, mode: 'insensitive' } }),
    ...(watched !== undefined && { watched }),
  };
}

export async function getUserMovies(userId: number, options: GetMoviesOptions = {}) {
  const { page = 1, limit = 8, sortBy = 'createdAt', order = 'desc' } = options;

  const where = buildMovieFilters(userId, options);

  const [movies, total] = await Promise.all([
    prisma.movie.findMany({
      where,
      orderBy: { [sortBy]: order },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.movie.count({ where }),
  ]);

  return {
    movies,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function createMovie(userId: number, input: CreateMovieInput) {
  return prisma.movie.create({
    data: {
      title: input.title,
      director: input.director,
      releaseYear: input.releaseYear,
      genre: input.genre,
      userID: userId,
      ...(input.description !== undefined && { description: input.description }),
      ...(input.watched !== undefined && { watched: input.watched }),
      ...(input.rating !== undefined && { rating: input.rating }),
      ...(input.imageUrl !== undefined && { imageUrl: input.imageUrl }),
    },
  });
}

export async function updateMovie(userId: number, movieId: number, input: CreateMovieInput) {
  const result = await prisma.movie.updateMany({
    where: {
      id: movieId,
      userID: userId,
    },
    data: {
      title: input.title,
      director: input.director,
      releaseYear: input.releaseYear,
      genre: input.genre,
      description: input.description ?? null,
      watched: input.watched ?? false,
      rating: input.rating ?? null,
      ...(input.imageUrl !== undefined && { imageUrl: input.imageUrl }),
    },
  });

  if (result.count === 0) {
    return null;
  }

  return prisma.movie.findFirst({
    where: {
      id: movieId,
      userID: userId,
    },
  });
}

export async function deleteMovie(userId: number, movieId: number) {
  const result = await prisma.movie.deleteMany({
    where: {
      id: movieId,
      userID: userId,
    },
  });

  return result.count > 0;
}

export async function getMovieById(userId: number, movieId: number) {
  return prisma.movie.findFirst({
    where: {
      id: movieId,
      userID: userId,
    },
  });
}

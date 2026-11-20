import { prisma } from "../config/database.js";

interface CreateMovieInput {
  title: string;
  director: string;
  releaseYear: number;
  genre: string;
  description?: string;
  watched?: boolean;
  rating?: number;
}

export async function getUserMovies(userId: number) {
  return prisma.movie.findMany({
    where: {
      userID: userId
    },
    orderBy: {
      createdAt: "desc"
    }
  });
}

export async function createMovie(userId: number, input: CreateMovieInput) {
  return prisma.movie.create({
    data: {
      title: input.title,
      director: input.director,
      releaseYear: input.releaseYear,
      genre: input.genre,
      userID: userId,
      ...(input.description !== undefined && {
        description: input.description
      }),
      ...(input.watched !== undefined && {
        watched: input.watched
      }),
      ...(input.rating !== undefined && {
        rating: input.rating
      })
    }
  });
}

export async function updateMovie(userId: number, movieId: number, input: CreateMovieInput) {
  const result = await prisma.movie.updateMany({
    where: {
      id: movieId,
      userID: userId
    },
    data: {
      title: input.title,
      director: input.director,
      releaseYear: input.releaseYear,
      genre: input.genre,
      description: input.description ?? null,
      watched: input.watched ?? false,
      rating: input.rating ?? null
    }
  });

  // Si no se ha actualizado ninguna película, no existe
  // o no pertenece a este usuario.
  if (result.count === 0) {
    return null;
  }

  return prisma.movie.findFirst({
    where: {
      id: movieId,
      userID: userId
    }
  });
}

export async function deleteMovie(userId: number, movieId: number) {
  const result = await prisma.movie.deleteMany({
    where: {
      id: movieId,
      userID: userId
    }
  });

  return result.count > 0;
}
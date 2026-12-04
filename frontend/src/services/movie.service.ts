const SERVER_ORIGIN = import.meta.env.VITE_API_URL.replace(/\/+$/, '');
const API_URL = `${SERVER_ORIGIN}/movies`;

export function getImageUrl(imageUrl?: string | null): string | null {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('http')) return imageUrl;
  return `${SERVER_ORIGIN}${imageUrl}`;
}

export interface Movie {
  id: number;
  title: string;
  director: string;
  releaseYear: number;
  genre: string;
  description: string | null;
  watched: boolean;
  rating: number | null;
  imageUrl?: string | null;
  createdAt: string;
  userID: number;
}

export interface MovieInput {
  title: string;
  director: string;
  releaseYear: number;
  genre: string;
  description?: string;
  watched?: boolean;
  rating?: number;
  image?: File | null;
}

export interface MovieFilters {
  search?: string;
  genre?: string;
  watched?: string;
  page?: number;
  limit?: number;
  sortBy?: 'title' | 'releaseYear' | 'createdAt';
  order?: 'asc' | 'desc';
}

export interface MoviesResponse {
  movies: Movie[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface MovieResponse {
  movie: Movie;
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }

  return data as T;
}

function buildMovieFormData(input: MovieInput): FormData {
  const formData = new FormData();
  formData.append('title', input.title);
  formData.append('director', input.director);
  formData.append('releaseYear', String(input.releaseYear));
  formData.append('genre', input.genre);
  formData.append('watched', String(Boolean(input.watched)));

  if (input.description !== undefined) {
    formData.append('description', input.description);
  }
  if (input.rating !== undefined) {
    formData.append('rating', String(input.rating));
  }
  if (input.image) {
    formData.append('image', input.image);
  }

  return formData;
}

// GET /movies
export async function getMovies(filters: MovieFilters = {}): Promise<MoviesResponse> {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  });

  const response = await fetch(`${API_URL}?${params.toString()}`, {
    credentials: 'include',
  });

  return handleResponse<MoviesResponse>(response);
}

// GET /movies/:id
export async function getMovieById(id: number): Promise<Movie> {
  const response = await fetch(`${API_URL}/${id}`, {
    credentials: 'include',
  });

  const data = await handleResponse<MovieResponse>(response);
  return data.movie;
}

// POST /movies
export async function createMovie(input: MovieInput): Promise<Movie> {
  const response = await fetch(API_URL, {
    method: 'POST',
    credentials: 'include',
    body: buildMovieFormData(input),
  });

  const data = await handleResponse<MovieResponse>(response);
  return data.movie;
}

// PUT /movies/:id
export async function updateMovie(id: number, input: MovieInput): Promise<Movie> {
  const response = await fetch(`${API_URL}/${id}`, {
    method: 'PUT',
    credentials: 'include',
    body: buildMovieFormData(input),
  });

  const data = await handleResponse<MovieResponse>(response);
  return data.movie;
}

// DELETE /movies/:id
export async function deleteMovie(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  });

  await handleResponse<{ message: string }>(response);
}
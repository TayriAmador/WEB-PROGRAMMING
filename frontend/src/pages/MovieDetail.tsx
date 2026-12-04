import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getMovieById, getImageUrl, type Movie } from '../services/movie.service';

function MovieDetail() {
  const { id } = useParams<{ id: string }>();

  const [movie, setMovie] = useState<Movie | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadMovie() {
      try {
        setLoading(true);
        setError('');

        const movieId = Number(id);
        if (!id || !Number.isInteger(movieId) || movieId <= 0) {
          throw new Error('Invalid movie ID');
        }

        const data = await getMovieById(movieId);
        setMovie(data);
      } catch (error) {
        setError(error instanceof Error ? error.message : 'Could not load movie');
      } finally {
        setLoading(false);
      }
    }

    loadMovie();
  }, [id]);

  return (
    <div className="app-container">
      <header className="navbar">
        <div className="navbar-inner">
          <Link to="/" className="brand">
            MoviesBox
          </Link>
        </div>
      </header>

      <main className="main-content">
        <Link to="/" className="back-link">
          &larr; Back to collection
        </Link>

        {loading ? (
          <p className="loading-text">Loading movie...</p>
        ) : error ? (
          <div className="message error-message">{error}</div>
        ) : movie ? (
          <article className="movie-detail">
            {movie.imageUrl && (
              <img
                src={getImageUrl(movie.imageUrl) ?? ''}
                alt={`${movie.title} poster`}
                className="movie-detail-poster"
              />
            )}

            <div className="movie-detail-header">
              <div>
                <h1>{movie.title}</h1>
                <p className="movie-byline">Directed by {movie.director}</p>
              </div>

              <span className={`status-badge ${movie.watched ? 'watched' : 'pending'}`}>
                {movie.watched ? 'Watched' : 'Watchlist'}
              </span>
            </div>

            <div className="movie-detail-meta">
              <div>
                <span className="detail-label">Year</span>
                <span className="detail-value">{movie.releaseYear}</span>
              </div>

              <div>
                <span className="detail-label">Genre</span>
                <span className="detail-value">{movie.genre}</span>
              </div>

              <div>
                <span className="detail-label">Rating</span>
                <span className="detail-value">
                  {movie.rating !== null ? `${movie.rating} / 10` : 'Unrated'}
                </span>
              </div>
            </div>

            <div className="movie-detail-description">
              <h2>Notes</h2>
              <p>{movie.description || 'No notes added for this film.'}</p>
            </div>
          </article>
        ) : null}
      </main>
    </div>
  );
}

export default MovieDetail;
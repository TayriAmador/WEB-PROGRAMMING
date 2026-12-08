import { useEffect, useRef, useState, type FormEvent, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  getMovies,
  createMovie,
  updateMovie,
  deleteMovie,
  getImageUrl,
  type Movie,
  type MovieInput,
  type MovieFilters,
} from '../services/movie.service';
import type { User } from '../services/auth.service';

interface MoviesProps {
  user: User;
  onLogout: () => void;
}

const emptyForm: MovieInput = {
  title: '',
  director: '',
  releaseYear: new Date().getFullYear(),
  genre: '',
  description: '',
  watched: false,
};

const GENRES = [
  'Action',
  'Adventure',
  'Comedy',
  'Crime',
  'Drama',
  'Horror',
  'Romance',
  'Sci-Fi',
  'Thriller',
  'Animation',
  'Other',
];

function formatRating(rating: number | null) {
  if (rating === null) return '—';
  return rating === 10 ? '10' : rating.toFixed(1);
}

function Movies({ user, onLogout }: MoviesProps) {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [form, setForm] = useState<MovieInput>(emptyForm);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [editingMovie, setEditingMovie] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 6,
    total: 0,
    totalPages: 0,
  });

  const [filters, setFilters] = useState<MovieFilters>({
    page: 1,
    limit: 6,
    sortBy: 'createdAt',
    order: 'desc',
  });

  const [searchInput, setSearchInput] = useState('');
  const [genreFilter, setGenreFilter] = useState('');
  const [watchedFilter, setWatchedFilter] = useState('');

  const isFirstRender = useRef(true);

  async function loadMovies(nextFilters: MovieFilters = filters) {
    try {
      setLoading(true);
      setError('');
      const result = await getMovies(nextFilters);
      setMovies(result.movies);
      setPagination(result.pagination);
      setFilters(nextFilters);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load movies');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function fetchInitialMovies() {
      try {
        const result = await getMovies({
          page: 1,
          limit: 6,
          sortBy: 'createdAt',
          order: 'desc',
        });
        if (cancelled) return;
        setMovies(result.movies);
        setPagination(result.pagination);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Could not load movies');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void fetchInitialMovies();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const timer = setTimeout(() => {
      void loadMovies({
        page: 1,
        limit: 6,
        search: searchInput.trim(),
        genre: genreFilter,
        watched: watchedFilter || undefined,
        sortBy: filters.sortBy ?? 'createdAt',
        order: filters.order ?? 'desc',
      });
    }, 250);

    return () => clearTimeout(timer);
  }, [searchInput, genreFilter, watchedFilter]);

  function clearFilters() {
    setSearchInput('');
    setGenreFilter('');
    setWatchedFilter('');
  }

  function changePage(newPage: number) {
    void loadMovies({ ...filters, page: newPage });
  }

  function changeSorting(sortBy: 'title' | 'releaseYear' | 'createdAt', order: 'asc' | 'desc') {
    void loadMovies({ ...filters, page: 1, sortBy, order });
  }

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]:
        name === 'releaseYear'
          ? Number(value)
          : name === 'rating'
            ? value === ''
              ? undefined
              : Number(value)
            : name === 'watched'
              ? value === 'true'
              : value,
    }));
  }

  function resetFileInput() {
    setImageFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function openNewForm() {
    setEditingMovie(null);
    setForm(emptyForm);
    resetFileInput();
    setShowForm(true);
    setError('');
    setSuccess('');
  }

  function startEditing(movie: Movie) {
    setEditingMovie(movie.id);
    setForm({
      title: movie.title,
      director: movie.director,
      releaseYear: movie.releaseYear,
      genre: GENRES.includes(movie.genre) ? movie.genre : 'Other',
      description: movie.description ?? '',
      watched: movie.watched,
      rating: movie.rating ?? undefined,
    });
    resetFileInput();
    setShowForm(true);
    setError('');
    setSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeForm() {
    setEditingMovie(null);
    setForm(emptyForm);
    resetFileInput();
    setShowForm(false);
    setError('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const input: MovieInput = {
        ...form,
        title: form.title.trim(),
        director: form.director.trim(),
        genre: form.genre.trim(),
        description: form.description?.trim(),
        image: imageFile,
      };

      if (editingMovie !== null) {
        await updateMovie(editingMovie, input);
        setSuccess('Movie updated.');
      } else {
        await createMovie(input);
        setSuccess('Movie added to your collection.');
      }

      setEditingMovie(null);
      setForm(emptyForm);
      resetFileInput();
      setShowForm(false);

      await loadMovies({ ...filters, page: 1 });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    const confirmed = window.confirm('Delete this movie from your collection?');
    if (!confirmed) return;

    try {
      setError('');
      setSuccess('');
      await deleteMovie(id);

      if (editingMovie === id) closeForm();
      setSuccess('Movie deleted.');

      const remainingTotal = pagination.total - 1;
      const lastPage = Math.max(1, Math.ceil(remainingTotal / pagination.limit));

      await loadMovies({
        ...filters,
        page: Math.min(pagination.page, lastPage),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete movie');
    }
  }

  const hasActiveFilters = Boolean(searchInput || genreFilter || watchedFilter);

  return (
    <div className="app-container">
      <header className="navbar">
        <div className="navbar-inner">
          <div className="navbar-spacer" />

          <Link to="/" className="brand">
            MOVIES<span>BOX</span>
          </Link>

          <div className="user-menu">
            <span className="user-name">{user.name}</span>
            <button type="button" className="nav-signout" onClick={onLogout}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <div className="page-header">
          <div className="page-heading">
            <h1>Collection</h1>
            <span className="page-count">
              {pagination.total} {pagination.total === 1 ? 'film' : 'films'}
            </span>
          </div>

          <div className="header-search">
            <input
              type="text"
              placeholder="Search title or director..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </div>
        </div>

        <section className="toolbar" aria-label="Filter and sort movies">
          <div className="toolbar-left">
            <div className="status-tabs" role="tablist" aria-label="Filter by status">
              <button
                type="button"
                className={`tab-btn ${watchedFilter === '' ? 'active' : ''}`}
                onClick={() => setWatchedFilter('')}
              >
                All
              </button>
              <span className="tab-dot">&middot;</span>
              <button
                type="button"
                className={`tab-btn ${watchedFilter === 'true' ? 'active' : ''}`}
                onClick={() => setWatchedFilter('true')}
              >
                Watched
              </button>
              <span className="tab-dot">&middot;</span>
              <button
                type="button"
                className={`tab-btn ${watchedFilter === 'false' ? 'active' : ''}`}
                onClick={() => setWatchedFilter('false')}
              >
                Watchlist
              </button>
            </div>

            <span className="tab-dot">&middot;</span>

            <select
              className="inline-select"
              aria-label="Filter by genre"
              value={genreFilter}
              onChange={(event) => setGenreFilter(event.target.value)}
            >
              <option value="">Genres</option>
              {GENRES.map((genre) => (
                <option key={genre} value={genre}>
                  {genre}
                </option>
              ))}
            </select>

            <span className="tab-dot">&middot;</span>

            <label className="sort-control">
              <span>Sort:</span>
              <select
                className="inline-select"
                aria-label="Sort movies"
                value={`${filters.sortBy ?? 'createdAt'}:${filters.order ?? 'desc'}`}
                onChange={(event) => {
                  const [sortBy, order] = event.target.value.split(':') as [
                    'title' | 'releaseYear' | 'createdAt',
                    'asc' | 'desc',
                  ];
                  changeSorting(sortBy, order);
                }}
              >
                <option value="createdAt:desc">Recently added</option>
                <option value="createdAt:asc">Oldest added</option>
                <option value="title:asc">Title (A–Z)</option>
                <option value="title:desc">Title (Z–A)</option>
                <option value="releaseYear:desc">Year (newest)</option>
                <option value="releaseYear:asc">Year (oldest)</option>
              </select>
            </label>

            {hasActiveFilters && (
              <button type="button" className="reset-link" onClick={clearFilters}>
                Reset
              </button>
            )}
          </div>

          <button type="button" className="add-movie-btn" onClick={openNewForm}>
            + Add movie
          </button>
        </section>

        {error && <p className="message error-message">{error}</p>}
        {success && <p className="message success-message">{success}</p>}

        {showForm && (
          <section className="form-panel">
            <div className="form-panel-header">
              <h2>{editingMovie !== null ? 'Edit movie' : 'New movie'}</h2>
              <button type="button" className="btn btn-ghost" onClick={closeForm}>
                Close
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div>
                  <label htmlFor="title">Title</label>
                  <input
                    id="title"
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    placeholder="e.g. In the Mood for Love"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="director">Director</label>
                  <input
                    id="director"
                    name="director"
                    value={form.director}
                    onChange={handleChange}
                    placeholder="e.g. Wong Kar-wai"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="releaseYear">Year</label>
                  <input
                    id="releaseYear"
                    name="releaseYear"
                    type="number"
                    min="1888"
                    max="2100"
                    value={form.releaseYear}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="genre">Genre</label>
                  <select
                    id="genre"
                    name="genre"
                    value={form.genre}
                    onChange={handleChange}
                    required
                  >
                    <option value="" disabled>
                      Select a genre
                    </option>
                    {GENRES.map((genre) => (
                      <option key={genre} value={genre}>
                        {genre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="rating">Rating (0–10)</label>
                  <input
                    id="rating"
                    name="rating"
                    type="number"
                    min="0"
                    max="10"
                    step="0.1"
                    value={form.rating ?? ''}
                    onChange={handleChange}
                    placeholder="Optional"
                  />
                </div>

                <div>
                  <label htmlFor="watched">Status</label>
                  <select
                    id="watched"
                    name="watched"
                    value={String(form.watched)}
                    onChange={handleChange}
                  >
                    <option value="false">Watchlist</option>
                    <option value="true">Watched</option>
                  </select>
                </div>

                <div className="full-width">
                  <label htmlFor="image">Poster image (JPG, PNG, WebP — optional)</label>
                  <input
                    ref={fileInputRef}
                    id="image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
                  />
                </div>

                <div className="full-width">
                  <label htmlFor="description">Notes / Synopsis</label>
                  <textarea
                    id="description"
                    name="description"
                    value={form.description ?? ''}
                    onChange={handleChange}
                    placeholder="Optional notes or synopsis..."
                    rows={3}
                  />
                </div>
              </div>

              <div className="form-actions">
                <button className="btn btn-primary" type="submit" disabled={saving}>
                  {saving ? 'Saving...' : editingMovie !== null ? 'Save changes' : 'Add movie'}
                </button>
                <button className="btn btn-secondary" type="button" onClick={closeForm}>
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {loading ? (
          <p className="loading-text">Loading collection...</p>
        ) : movies.length === 0 ? (
          <div className="empty-state">
            <h2>No movies found</h2>
            <p>
              {hasActiveFilters
                ? 'Try adjusting or resetting your filters.'
                : 'Add your first movie to start building your collection.'}
            </p>
          </div>
        ) : (
          <div className="movie-grid">
            {movies.map((movie) => (
              <article className="movie-card" key={movie.id}>
                <div className="movie-poster-wrap">
                  {movie.imageUrl ? (
                    <img
                      src={getImageUrl(movie.imageUrl) ?? ''}
                      alt={`${movie.title} poster`}
                      className="movie-card-poster"
                    />
                  ) : (
                    <div className="movie-poster-placeholder">NO POSTER</div>
                  )}
                </div>

                <div className="movie-card-body">
                  <div className="movie-card-top">
                    <div className="movie-card-info">
                      <div className="movie-card-meta">
                        <span>{movie.genre}</span>
                        <span className="meta-dash">&mdash;</span>
                        <span className={`meta-status ${movie.watched ? 'watched' : 'pending'}`}>
                          {movie.watched ? 'Watched' : 'Watchlist'}
                        </span>
                      </div>

                      <h2 className="movie-title">
                        <Link to={`/movies/${movie.id}`}>{movie.title}</Link>
                      </h2>

                      <p className="movie-byline">
                        {movie.director} &middot; {movie.releaseYear}
                      </p>

                      {movie.description && (
                        <p className="movie-description">{movie.description}</p>
                      )}
                    </div>

                    <div
                      className={`movie-rating ${
                        movie.rating === null
                          ? 'unrated'
                          : movie.rating >= 8.5
                            ? 'rating-high'
                            : 'rating-mid'
                      }`}
                      title={movie.rating !== null ? `${movie.rating} / 10` : 'Unrated'}
                    >
                      {formatRating(movie.rating)}
                    </div>
                  </div>

                  <div className="card-actions">
                    <Link to={`/movies/${movie.id}`} className="action-link">
                      Details
                    </Link>
                    <button
                      type="button"
                      className="action-link"
                      onClick={() => startEditing(movie)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="action-link action-delete"
                      onClick={() => handleDelete(movie.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {!loading && pagination.totalPages > 1 && (
          <nav className="pagination" aria-label="Pagination">
            <button
              className="btn btn-secondary"
              disabled={pagination.page <= 1}
              onClick={() => changePage(pagination.page - 1)}
            >
              Previous
            </button>

            <span>
              Page {pagination.page} of {pagination.totalPages}
            </span>

            <button
              className="btn btn-secondary"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => changePage(pagination.page + 1)}
            >
              Next
            </button>
          </nav>
        )}
      </main>
    </div>
  );
}

export default Movies;
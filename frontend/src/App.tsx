import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MovieDetail from './pages/MovieDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import Movies from './pages/Movies';

import { getSession, logout, type User } from './services/auth.service';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  // Check whether the user already has an active session
  useEffect(() => {
    async function checkSession() {
      try {
        const currentUser = await getSession();
        setUser(currentUser);
      } catch {
        setUser(null);
      } finally {
        setCheckingSession(false);
      }
    }

    checkSession();
  }, []);

  async function handleLogout() {
    try {
      await logout();
      setUser(null);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  }

  if (checkingSession) {
    return <p>Checking session...</p>;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to="/" replace /> : <Login onLogin={(user) => setUser(user)} />}
        />

        <Route
          path="/register"
          element={
            user ? <Navigate to="/" replace /> : <Register onRegister={(user) => setUser(user)} />
          }
        />
        <Route
          path="/movies/:id"
          element={user ? <MovieDetail /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/"
          element={
            user ? <Movies user={user} onLogout={handleLogout} /> : <Navigate to="/login" replace />
          }
        />

        <Route path="*" element={<Navigate to={user ? '/' : '/login'} replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

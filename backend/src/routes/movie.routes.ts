import { Router } from 'express';
import {
  getMovies,
  addMovie,
  editMovie,
  removeMovie,
  getMovie
} from '../controllers/movie.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.get('/search', requireAuth, getMovies);
router.get('/', requireAuth, getMovies);
router.get('/:id', requireAuth, getMovie);
router.post('/', requireAuth, upload.single('image'), addMovie);
router.put('/:id', requireAuth, upload.single('image'), editMovie);
router.delete('/:id', requireAuth, removeMovie);
export default router;

import { Router } from "express";
import { getMovies, addMovie, editMovie, removeMovie} from "../controllers/movie.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", requireAuth, getMovies);
router.post("/", requireAuth, addMovie);
router.put("/:id", requireAuth, editMovie);
router.delete("/:id", requireAuth, removeMovie);
export default router;
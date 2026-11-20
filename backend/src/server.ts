
import express from "express";
import { sessionMiddleware } from "./config/session.js";
import authRoutes from "./routes/auth.routes.js"
import movieRoutes from "./routes/movie.routes.js"

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());
app.use(sessionMiddleware);

app.use("/auth", authRoutes);
app.use("/movies", movieRoutes);

app.get("/", (_req, res) => {
  res.json({
    message: "Movie Collection API is running"
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

import cors from "cors";
import express from "express";
import { errorHandler } from "./middleware/errorHandler";
import { requireAuth } from "./middleware/requireAuth";
import { apiRouter } from "./routes";
import { authRoutes } from "./routes/authRoutes";

export const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api", requireAuth, apiRouter);

// Must be registered last: Express error middleware is identified by arity.
app.use(errorHandler);

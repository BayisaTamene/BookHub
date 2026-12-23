import express from "express";
import healthRouter from "./modules/health/health.routes.js";
import notFoundHandler from "./middleware/not-found.middleware.js";
import errorHandler from "./middleware/error.middleware.js";
import { categoriesRouter } from "./modules/categories/categories.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import session from "express-session";
import { env } from "./config/env.js";
import { sessionStore } from "./config/session-store.js";
import { booksRouter } from "./modules/books/books.routes.js";
import { favoritesRouter } from "./modules/favorites/favorites.routes.js";
import { readingProgressRouter } from "./modules/reading-progress/reading-progress.routes.js";
import { authorsRouter } from "./modules/authors/authors.routes.js";

const app = express();

// Prevent sensitive URL parameters, including password-reset tokens,
// from being sent to other websites through the Referer header.
app.use((_req, res, next) => {
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});

// Limit JSON request bodies to prevent unnecessarily large payloads.
app.use(express.json({ limit: "100kb" }));
// Configure server-managed sessions.
app.use(
  session({
    store: sessionStore,
    name: "bookhub.sid",
    secret: env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  }),
);

// Register application routes.
app.use("/api/health", healthRouter);

app.use("/api/categories", categoriesRouter);

app.use("/api/authors", authorsRouter);

app.use("/api/books", booksRouter);

app.use("/api/favorites", favoritesRouter);

app.use("/api/reading-progress", readingProgressRouter);

app.use("/api/auth", authRouter);

// Handle requests that don't match any registered route.
app.use(notFoundHandler);

// Handle all forwarded errors centrally.
app.use(errorHandler);

export default app;

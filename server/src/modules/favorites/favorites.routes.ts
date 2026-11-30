
import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { bookIdSchema } from "../books/books.query.schema.js";
import {
  getFavorites,
  addFavorite,
  removeFavorite,
} from "./favorites.controller.js";

const router = Router();

// Require authentication for every favorites operation.
router.use(authenticate);

// Retrieve the authenticated user's favorites.
router.get("/", getFavorites);

// Add a book to the authenticated user's favorites.
router.post(
  "/:id",
  validate(bookIdSchema, "params"),
  addFavorite,
);

// Remove a book from the authenticated user's favorites.
router.delete(
  "/:id",
  validate(bookIdSchema, "params"),
  removeFavorite,
);

export { router as favoritesRouter };

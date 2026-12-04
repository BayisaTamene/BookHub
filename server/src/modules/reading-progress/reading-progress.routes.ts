import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { bookIdSchema } from "../books/books.query.schema.js";
import {
  getReadingProgress,
  updateReadingProgress,
} from "./reading-progress.controller.js";
import { updateReadingProgressSchema } from "./reading-progress.schema.js";

const router = Router();

// Require authentication for every reading-progress operation.
router.use(authenticate);

// Retrieve the authenticated user's progress for a book.
router.get("/:id", validate(bookIdSchema, "params"), getReadingProgress);

// Create or update the authenticated user's reading position.
router.put(
  "/:id",
  validate(bookIdSchema, "params"),
  validate(updateReadingProgressSchema, "body"),
  updateReadingProgress,
);

export { router as readingProgressRouter };

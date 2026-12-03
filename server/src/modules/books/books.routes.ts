import { Router } from "express";
import { validate } from "../../middleware/validate.middleware.js";
import { booksQuerySchema, bookIdSchema } from "./books.query.schema.js";
import {
  createBook,
  getBooks,
  getBookById,
  getAdminBooks,
  publishBook,
  unpublishBook,
} from "./books.controller.js";
import { downloadBook } from "./books.download.controller.js";
import { readBook } from "./books.read.controller.js";
import {
  authenticate,
  authorizeAdmin,
} from "../../middleware/auth.middleware.js";
import { uploadBookAndCover } from "../../middleware/upload.middleware.js";
import { getBookCover } from "./books.cover.controller.js";

const router = Router();

// Retrieve the paginated book catalog for administrators.
router.get(
  "/admin",
  authenticate,
  authorizeAdmin,
  validate(booksQuerySchema, "query"),
  getAdminBooks,
);

// Publish a draft book (administrators only).
router.patch(
  "/:id/publish",
  authenticate,
  authorizeAdmin,
  validate(bookIdSchema, "params"),
  publishBook,
);

// Unpublish a published book (administrators only).
router.patch(
  "/:id/unpublish",
  authenticate,
  authorizeAdmin,
  validate(bookIdSchema, "params"),
  unpublishBook,
);

// Retrieve the paginated public book catalog.
router.get("/", validate(booksQuerySchema, "query"), getBooks);

// Retrieve one publicly available book by its UUID.
router.get("/:id", validate(bookIdSchema, "params"), getBookById);

// Download a publicly available book by its UUID.
router.get("/:id/download", validate(bookIdSchema, "params"), downloadBook);

// Stream a publicly available book for in-browser reading.
router.get("/:id/read", validate(bookIdSchema, "params"), readBook);

// Display a publicly available book cover by its UUID.
router.get("/:id/cover", validate(bookIdSchema, "params"), getBookCover);

// Allow administrators to upload a book with an optional cover image.
router.post(
  "/",
  authenticate,
  authorizeAdmin,
  uploadBookAndCover.fields([
    { name: "bookFile", maxCount: 1 },
    { name: "coverImage", maxCount: 1 },
  ]),
  createBook,
);

export { router as booksRouter };

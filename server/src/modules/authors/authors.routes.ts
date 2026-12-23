import { Router } from "express";
import {
  authenticate,
  authorizeAdmin,
} from "../../middleware/auth.middleware.js";
import { createAuthor, getAuthors } from "./authors.controller.js";
const router = Router();

router.get("/", authenticate, authorizeAdmin, getAuthors);

router.post("/", authenticate, authorizeAdmin, createAuthor);

export { router as authorsRouter };

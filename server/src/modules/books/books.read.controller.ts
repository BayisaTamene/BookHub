import type { Request, Response, NextFunction } from "express";
import { pipeline } from "node:stream/promises";
import { prisma } from "../../config/prisma.js";
import { bookIdSchema } from "./books.query.schema.js";
import AppError from "../../utils/app-error.js";
import { storage } from "../../infrastructure/storage/storage.service.js";
import type { z } from "zod";

// Stream a publicly available book for in-browser reading.
export const readBook = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = res.locals.validated.params as z.infer<
      typeof bookIdSchema
    >;

    // Retrieve only an eligible book.
    const book = await prisma.book.findFirst({
      where: {
        id,
        status: "PUBLISHED",
        archivedAt: null,
        deletedAt: null,
      },
      select: {
        fileKey: true,
        fileFormat: true,
      },
    });

    if (!book || !book.fileKey || !book.fileFormat) {
      throw new AppError("Book file not found.", 404);
    }

    // Determine the correct content type.
    const contentTypes = {
      PDF: "application/pdf",
      EPUB: "application/epub+zip",
    } as const;

    const fileStream = await storage.read(book.fileKey);

    // Configure the response for in-browser reading.
    res.setHeader("Content-Type", contentTypes[book.fileFormat]);
    res.setHeader("Content-Disposition", "inline");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "no-store");

    // Stream the private file to the reader.
    await pipeline(fileStream, res);
  } catch (error) {
    if (res.headersSent || res.destroyed) {
      return;
    }

    next(error);
  }
};
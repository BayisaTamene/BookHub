
import type { Request, Response, NextFunction } from "express";
import { pipeline } from "node:stream/promises";
import { prisma } from "../../config/prisma.js";
import { bookIdSchema } from "./books.query.schema.js";
import AppError from "../../utils/app-error.js";
import { storage } from "../../infrastructure/storage/storage.service.js";
import type { z } from "zod";

// Serve a cover image for a publicly available book.
export const getBookCover = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = res.locals.validated.params as z.infer<
      typeof bookIdSchema
    >;

    // Retrieve only an eligible book and its cover metadata.
    const book = await prisma.book.findFirst({
      where: {
        id,
        status: "PUBLISHED",
        archivedAt: null,
        deletedAt: null,
      },
      select: {
        coverImageKey: true,
        coverImageFormat: true,
      },
    });

    if (!book || !book.coverImageKey || !book.coverImageFormat) {
      throw new AppError("Book cover not found.", 404);
    }

    // Determine the correct image content type.
    const contentTypes = {
      JPEG: "image/jpeg",
      PNG: "image/png",
      WEBP: "image/webp",
    } as const;

    const contentType = contentTypes[book.coverImageFormat];

    // Retrieve the private image through the storage abstraction.
    const imageStream = await storage.read(book.coverImageKey);

    // Set safe image response headers.
    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", "inline");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "no-store");

    // Stream the image directly to the browser.
    await pipeline(imageStream, res);
  } catch (error) {
    // Avoid forwarding errors when the response has started or been destroyed.
    if (res.headersSent || res.destroyed) {
      return;
    }

    next(error);
  }
};

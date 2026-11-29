
import type { Request, Response, NextFunction } from "express";
import { pipeline } from "node:stream/promises";
import { prisma } from "../../config/prisma.js";
import { bookIdSchema } from "./books.query.schema.js";
import AppError from "../../utils/app-error.js";
import { storage } from "../../infrastructure/storage/storage.service.js";
import type { z } from "zod";

// Download a publicly available book.
export const downloadBook = async (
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
        id: true,
        title: true,
        fileKey: true,
        fileFormat: true,
      },
    });

    if (!book || !book.fileKey || !book.fileFormat) {
      throw new AppError("Book file not found.", 404);
    }

    // Determine the correct file extension and content type.
    const fileDetails = {
      PDF: {
        extension: "pdf",
        contentType: "application/pdf",
      },
      EPUB: {
        extension: "epub",
        contentType: "application/epub+zip",
      },
    } as const;

    const details = fileDetails[book.fileFormat];

    // Sanitize the title for use as a download filename.
    const safeTitle = book.title
      .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "_")
      .trim();

    const filename = `${safeTitle}.${details.extension}`;

    // Create an ASCII fallback for older download clients.
    const fallbackFilename = filename.replace(/[^\x20-\x7E]/g, "_");

    // Encode the original filename safely for UTF-8 HTTP headers.
    const encodedFilename = encodeURIComponent(filename).replace(
      /['()*]/g,
      (character) =>
        `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
    );

    // Retrieve the private file through the storage abstraction.
    const fileStream = await storage.read(book.fileKey);

    // Set safe download response headers.
    res.setHeader("Content-Type", details.contentType);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${fallbackFilename}"; filename*=UTF-8''${encodedFilename}`,
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "no-store");

    // Stream the file directly to the client.
    await pipeline(fileStream, res);
  } catch (error) {
    // Avoid forwarding errors when the response has started or been destroyed.
    if (res.headersSent || res.destroyed) {
      return;
    }

    next(error);
  }
};

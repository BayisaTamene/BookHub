import type { Request, Response, NextFunction } from "express";
import type { z } from "zod";
import { randomUUID } from "node:crypto";

import { prisma } from "../../config/prisma.js";
import AppError from "../../utils/app-error.js";
import { storage } from "../../infrastructure/storage/storage.service.js";
import { validateFileType } from "../../infrastructure/storage/file-validation.service.js";
import { bookIdSchema } from "./books.query.schema.js";

// Replace the stored book file without risking the existing file.
export const replaceBookFile = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  let quarantineKey: string | undefined;
  let permanentKey: string | undefined;
  let replacementActivated = false;

  try {
    const { id } = res.locals.validated.params as z.infer<typeof bookIdSchema>;

    const uploadedFile = _req.file;
    quarantineKey = uploadedFile?.filename;

    if (!quarantineKey) {
      throw new AppError("Book file is required.", 400);
    }

    const book = await prisma.book.findFirst({
      where: {
        id,
        archivedAt: null,
        deletedAt: null,
      },
      select: {
        fileKey: true,
      },
    });

    if (!book) {
      throw new AppError("Book not found.", 404);
    }

    const detectedFormat = await validateFileType(quarantineKey, "book");

    if (detectedFormat !== "PDF" && detectedFormat !== "EPUB") {
      throw new AppError("Invalid book file format.", 415);
    }

    permanentKey = `books/${randomUUID()}`;

    await storage.move(quarantineKey, permanentKey);
    quarantineKey = undefined;

    const result = await prisma.book.updateMany({
      where: {
        id,
        fileKey: book.fileKey,
        archivedAt: null,
        deletedAt: null,
      },
      data: {
        fileKey: permanentKey,
        fileFormat: detectedFormat,
        updatedById: _req.user!.id,
      },
    });

    if (result.count === 0) {
      throw new AppError(
        "The book changed before its file could be replaced. Refresh and try again.",
        409,
      );
    }

    replacementActivated = true;

    // The old file is no longer referenced, so remove it after the update.
    if (book.fileKey) {
      await storage.delete(book.fileKey).catch((error: unknown) => {
        console.error("Old book file cleanup failed:", error);
      });
    }

    res.status(200).json({
      success: true,
      message: "Book file replaced successfully.",
    });
  } catch (error) {
    if (!replacementActivated) {
      const keysToDelete = [permanentKey, quarantineKey];

      for (const key of keysToDelete) {
        if (!key) continue;

        await storage.delete(key).catch((cleanupError: unknown) => {
          console.error("Replacement file cleanup failed:", cleanupError);
        });
      }
    }

    next(error);
  }
};

// Replace the stored cover image without risking the existing image.
export const replaceBookCover = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  let quarantineKey: string | undefined;
  let permanentKey: string | undefined;
  let replacementActivated = false;

  try {
    const { id } = res.locals.validated.params as z.infer<typeof bookIdSchema>;

    const uploadedFile = _req.file;
    quarantineKey = uploadedFile?.filename;

    if (!quarantineKey) {
      throw new AppError("Cover image is required.", 400);
    }

    const book = await prisma.book.findFirst({
      where: {
        id,
        archivedAt: null,
        deletedAt: null,
      },
      select: {
        coverImageKey: true,
      },
    });

    if (!book) {
      throw new AppError("Book not found.", 404);
    }

    const detectedFormat = await validateFileType(quarantineKey, "image");

    if (
      detectedFormat !== "JPEG" &&
      detectedFormat !== "PNG" &&
      detectedFormat !== "WEBP"
    ) {
      throw new AppError("Invalid cover image format.", 415);
    }

    permanentKey = `covers/${randomUUID()}`;

    await storage.move(quarantineKey, permanentKey);
    quarantineKey = undefined;

    const result = await prisma.book.updateMany({
      where: {
        id,
        coverImageKey: book.coverImageKey,
        archivedAt: null,
        deletedAt: null,
      },
      data: {
        coverImageKey: permanentKey,
        coverImageFormat: detectedFormat,
        updatedById: _req.user!.id,
      },
    });

    if (result.count === 0) {
      throw new AppError(
        "The book changed before its cover could be replaced. Refresh and try again.",
        409,
      );
    }

    replacementActivated = true;

    // The old image is no longer referenced, so remove it after the update.
    if (book.coverImageKey) {
      await storage.delete(book.coverImageKey).catch((error: unknown) => {
        console.error("Old cover image cleanup failed:", error);
      });
    }

    res.status(200).json({
      success: true,
      message: "Book cover replaced successfully.",
    });
  } catch (error) {
    if (!replacementActivated) {
      const keysToDelete = [permanentKey, quarantineKey];

      for (const key of keysToDelete) {
        if (!key) continue;

        await storage.delete(key).catch((cleanupError: unknown) => {
          console.error("Replacement cover cleanup failed:", cleanupError);
        });
      }
    }

    next(error);
  }
};

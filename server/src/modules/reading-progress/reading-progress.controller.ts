import type { Request, Response, NextFunction } from "express";
import { prisma } from "../../config/prisma.js";
import AppError from "../../utils/app-error.js";

// Retrieve the authenticated user's reading progress for a book.
export const getReadingProgress = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = res.locals.validated.params as { id: string };
    const userId = req.user!.id;

    // Only allow reading progress for publicly available books.
    const book = await prisma.book.findFirst({
      where: {
        id,
        status: "PUBLISHED",
        archivedAt: null,
        deletedAt: null,
        fileKey: { not: null },
        fileFormat: { in: ["PDF", "EPUB"] },
      },
      select: {
        id: true,
      },
    });

    if (!book) {
      next(new AppError("Book not found or unavailable for reading.", 404));
      return;
    }

    // Retrieve only the progress belonging to the authenticated user.
    const progress = await prisma.readingProgress.findUnique({
      where: {
        userId_bookId: {
          userId,
          bookId: id,
        },
      },
      select: {
        currentPage: true,
        currentCfi: true,
        updatedAt: true,
      },
    });

    res.status(200).json({
      success: true,
      data: {
        progress,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Save or update the authenticated user's reading position.
export const updateReadingProgress = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = res.locals.validated.params as { id: string };
    const { currentPage, currentCfi } = res.locals.validated.body as {
      currentPage?: number;
      currentCfi?: string;
    };
    const userId = req.user!.id;

    // Verify that the book is publicly available and has a readable file.
    const book = await prisma.book.findFirst({
      where: {
        id,
        status: "PUBLISHED",
        archivedAt: null,
        deletedAt: null,
        fileKey: { not: null },
        fileFormat: { in: ["PDF", "EPUB"] },
      },
      select: {
        id: true,
        fileFormat: true,
      },
    });

    if (!book) {
      next(new AppError("Book not found or unavailable for reading.", 404));
      return;
    }

    // Ensure the submitted position matches the actual book format.
    if (
      (book.fileFormat === "PDF" && currentPage === undefined) ||
      (book.fileFormat === "EPUB" && currentCfi === undefined)
    ) {
      next(
        new AppError("Reading position does not match the book format.", 400),
      );
      return;
    }

    // Save the position using the unique user-book combination.
    const progress = await prisma.readingProgress.upsert({
      where: {
        userId_bookId: {
          userId,
          bookId: id,
        },
      },
      create: {
        userId,
        bookId: id,
        currentPage: currentPage ?? null,
        currentCfi: currentCfi ?? null,
      },
      update: {
        currentPage: currentPage ?? null,
        currentCfi: currentCfi ?? null,
      },
      select: {
        currentPage: true,
        currentCfi: true,
        updatedAt: true,
      },
    });

    res.status(200).json({
      success: true,
      message: "Reading progress saved.",
      data: {
        progress,
      },
    });
  } catch (error) {
    next(error);
  }
};


import type { Request, Response, NextFunction } from "express";
import { prisma } from "../../config/prisma.js";
import AppError from "../../utils/app-error.js";
// Retrieve the authenticated user's publicly available favorites.
export const getFavorites = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const favorites = await prisma.favorite.findMany({
      where: {
        userId: req.user!.id,
        book: {
          status: "PUBLISHED",
          archivedAt: null,
          deletedAt: null,
        },
      },
      select: {
        createdAt: true,
        book: {
          select: {
            id: true,
            title: true,
            description: true,
            isbn: true,
            originalPublishedAt: true,
            coverImageKey: true,
            category: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
            authors: {
              select: {
                author: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // Return public book information without internal storage keys.
    const data = favorites.map(({ createdAt, book }) => {
      const { coverImageKey, ...publicBook } = book;

      return {
        createdAt,
        book: {
          ...publicBook,
          coverImageUrl: coverImageKey
            ? `/api/books/${book.id}/cover`
            : null,
        },
      };
    });

    res.status(200).json({
      success: true,
      data: {
        favorites: data,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Add a publicly available book to the authenticated user's favorites.
export const addFavorite = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = res.locals.validated.params as { id: string };
    const userId = req.user!.id;

    const book = await prisma.book.findFirst({
      where: {
        id,
        status: "PUBLISHED",
        archivedAt: null,
        deletedAt: null,
      },
      select: {
        id: true,
      },
    });

    if (!book) {
      next(new AppError("Book not found.", 404));
      return;
    }

    // The composite key makes adding an existing favorite idempotent.
    await prisma.favorite.upsert({
      where: {
        userId_bookId: {
          userId,
          bookId: id,
        },
      },
      create: {
        userId,
        bookId: id,
      },
      update: {},
    });

    res.status(200).json({
      success: true,
      message: "Book added to favorites.",
    });
  } catch (error) {
    next(error);
  }
};

// Remove a favorite belonging to the authenticated user.
export const removeFavorite = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = res.locals.validated.params as { id: string };

    const result = await prisma.favorite.deleteMany({
      where: {
        userId: req.user!.id,
        bookId: id,
      },
    });

    res.status(200).json({
      success: true,
      message: result.count > 0
        ? "Book removed from favorites."
        : "Book was not in favorites.",
    });
  } catch (error) {
    next(error);
  }
};

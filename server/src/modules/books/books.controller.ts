import type { Request, Response, NextFunction } from "express";
import type { z } from "zod";
import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { randomUUID } from "node:crypto";
import {
  booksQuerySchema,
  bookIdSchema,
  bookCreateSchema,
  bookUpdateSchema,
} from "./books.query.schema.js";
import AppError from "../../utils/app-error.js";
import { storage } from "../../infrastructure/storage/storage.service.js";
import { validateFileType } from "../../infrastructure/storage/file-validation.service.js";

// Infer the validated query type directly from the Zod schema.
type BooksQuery = z.infer<typeof booksQuerySchema>;

export const getBooks = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    // Use validated and transformed query parameters.
    const { page, limit, category, search } = res.locals.validated
      .query as BooksQuery;

    // Calculate how many records to skip for pagination.
    const skip = (page - 1) * limit;

    // Build filters for publicly available books.
    const where = {
      status: "PUBLISHED" as const,
      archivedAt: null,
      deletedAt: null,

      ...(category && {
        category: {
          slug: category,
        },
      }),

      ...(search && {
        OR: [
          {
            title: {
              contains: search,
              mode: "insensitive" as const,
            },
          },
          {
            description: {
              contains: search,
              mode: "insensitive" as const,
            },
          },
          {
            authors: {
              some: {
                author: {
                  name: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
              },
            },
          },
        ],
      }),
    };

    // Retrieve the current page and total matching record count.
    const [books, totalBooks] = await prisma.$transaction([
      prisma.book.findMany({
        where,
        skip,
        take: limit,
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
        orderBy: {
          createdAt: "desc",
        },
      }),

      prisma.book.count({ where }),
    ]);

    // Calculate pagination information.
    const totalPages = Math.ceil(totalBooks / limit);

    // Remove private storage keys and expose public cover URLs.
    const publicBooks = books.map(({ coverImageKey, ...book }) => ({
      ...book,
      coverImageUrl: coverImageKey ? `/api/books/${book.id}/cover` : null,
    }));

    res.status(200).json({
      success: true,
      data: {
        books: publicBooks,
        pagination: {
          page,
          limit,
          totalBooks,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

type BookIdParams = z.infer<typeof bookIdSchema>;

export const getBookById = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    // Use the validated UUID from the route parameters.
    const { id } = res.locals.validated.params as BookIdParams;

    // Retrieve one publicly available book.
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
        description: true,
        isbn: true,
        originalPublishedAt: true,
        coverImageKey: true,
        fileKey: true,
        fileFormat: true,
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
    });

    // Treat unavailable books as not found.
    if (!book) {
      next(new AppError("Book not found.", 404));
      return;
    }

    // Keep internal storage details out of the public response.
    const { fileKey, coverImageKey, ...publicBook } = book;

    res.status(200).json({
      success: true,
      data: {
        book: {
          ...publicBook,
          hasDownloadableFile: Boolean(fileKey && publicBook.fileFormat),
          coverImageUrl: coverImageKey ? `/api/books/${book.id}/cover` : null,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// Infer the validated book metadata type from the Zod schema.
type BookCreate = z.infer<typeof bookCreateSchema>;

export const createBook = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  // Track both files so they can be cleaned up if creation fails.
  let bookQuarantineKey: string | undefined;
  let coverQuarantineKey: string | undefined;

  let bookPermanentKey: string | undefined;
  let coverPermanentKey: string | undefined;

  let bookMoved = false;
  let coverMoved = false;
  let bookCreated = false;

  try {
    // Retrieve the uploaded files from Multer's fields middleware.
    const uploadedFiles = req.files as
      | Record<string, Express.Multer.File[]>
      | undefined;

    const bookFile = uploadedFiles?.bookFile?.[0];
    const coverImage = uploadedFiles?.coverImage?.[0];

    // Record quarantine keys before validation for reliable cleanup.
    bookQuarantineKey = bookFile?.filename;
    coverQuarantineKey = coverImage?.filename;

    // A book file is required, but a cover image is optional.
    if (!bookFile) {
      throw new AppError("Book file is required.", 400);
    }

    // Validate the metadata received from the multipart request.
    const result = bookCreateSchema.safeParse(req.body);

    if (!result.success) {
      throw new AppError("Invalid book metadata.", 400);
    }

    // Extract the validated metadata.
    const {
      title,
      description,
      isbn,
      categoryId,
      authorIds = [],
    } = result.data;

    // Reject duplicate author IDs.
    if (new Set(authorIds).size !== authorIds.length) {
      throw new AppError("Duplicate author IDs are not allowed.", 400);
    }

    // Verify that the selected category exists.
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });

    if (!category) {
      throw new AppError("Category not found.", 404);
    }

    // Verify that all selected authors exist.
    const authors = await prisma.author.findMany({
      where: {
        id: { in: authorIds },
      },
      select: { id: true },
    });

    if (authors.length !== authorIds.length) {
      throw new AppError("One or more authors were not found.", 404);
    }

    // Validate the actual content of the uploaded book file.
    const detectedBookFormat = await validateFileType(
      bookQuarantineKey!,
      "book",
    );

    if (detectedBookFormat !== "PDF" && detectedBookFormat !== "EPUB") {
      throw new AppError("Invalid book file format.", 415);
    }

    // Validate the actual content of the optional cover image.
    let detectedCoverFormat: "JPEG" | "PNG" | "WEBP" | undefined;

    if (coverQuarantineKey) {
      const detectedFormat = await validateFileType(
        coverQuarantineKey,
        "image",
      );

      if (
        detectedFormat !== "JPEG" &&
        detectedFormat !== "PNG" &&
        detectedFormat !== "WEBP"
      ) {
        throw new AppError("Invalid cover image format.", 415);
      }

      detectedCoverFormat = detectedFormat;
    }

    // Generate permanent storage keys for the validated files.
    bookPermanentKey = `books/${randomUUID()}`;

    if (coverQuarantineKey) {
      coverPermanentKey = `covers/${randomUUID()}`;
    }

    // Move the validated book file out of quarantine.
    await storage.move(bookQuarantineKey!, bookPermanentKey);
    bookMoved = true;

    // Move the validated cover image if one was uploaded.
    if (coverQuarantineKey && coverPermanentKey) {
      await storage.move(coverQuarantineKey, coverPermanentKey);
      coverMoved = true;
    }

    // Create the book and its author relationships.
    const book = await prisma.book.create({
      data: {
        title,
        description,
        isbn,
        categoryId,
        fileKey: bookPermanentKey,
        fileFormat: detectedBookFormat,
        coverImageKey: coverPermanentKey ?? null,
        coverImageFormat: detectedCoverFormat ?? null,
        createdById: req.user!.id,
        updatedById: req.user!.id,

        ...(authorIds.length > 0 && {
          authors: {
            create: authorIds.map((authorId) => ({
              author: {
                connect: { id: authorId },
              },
            })),
          },
        }),
      },
      select: {
        id: true,
        title: true,
        description: true,
        isbn: true,
        status: true,
        fileFormat: true,
        createdAt: true,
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
    });

    bookCreated = true;

    res.status(201).json({
      success: true,
      message: "Book created successfully.",
      data: { book },
    });
  } catch (error) {
    // Clean up both files if database creation did not succeed.
    if (!bookCreated) {
      const keysToDelete = [
        bookMoved ? bookPermanentKey : bookQuarantineKey,
        coverMoved ? coverPermanentKey : coverQuarantineKey,
      ];

      let cleanupError: unknown;

      // Attempt both cleanups even if the first one fails.
      for (const key of keysToDelete) {
        if (!key) continue;

        try {
          await storage.delete(key);
        } catch (error) {
          cleanupError ??= error;
        }
      }

      if (cleanupError) {
        next(cleanupError);
        return;
      }
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002" &&
      Array.isArray(error.meta?.target) &&
      error.meta.target.includes("isbn")
    ) {
      res.status(409).json({
        success: false,
        message: "A book with this ISBN already exists.",
      });
      return;
    }

    next(error);
  }
};

// Retrieve all active books for the administrator catalog.
export const getAdminBooks = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    // Use the same validated query parameters as the public catalog.
    const { page, limit, category, search } = res.locals.validated
      .query as BooksQuery;

    // Calculate the number of records to skip.
    const skip = (page - 1) * limit;

    // Include both DRAFT and PUBLISHED books, excluding archived and deleted ones.
    const where = {
      archivedAt: null,
      deletedAt: null,

      ...(category && {
        category: {
          slug: category,
        },
      }),

      ...(search && {
        OR: [
          {
            title: {
              contains: search,
              mode: "insensitive" as const,
            },
          },
          {
            description: {
              contains: search,
              mode: "insensitive" as const,
            },
          },
          {
            authors: {
              some: {
                author: {
                  name: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
              },
            },
          },
        ],
      }),
    };

    // Retrieve the current page and total matching book count.
    const [books, totalBooks] = await prisma.$transaction([
      prisma.book.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          title: true,
          description: true,
          isbn: true,
          originalPublishedAt: true,
          status: true,
          publishedAt: true,
          fileFormat: true,
          createdAt: true,
          updatedAt: true,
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
        orderBy: {
          createdAt: "desc",
        },
      }),

      prisma.book.count({ where }),
    ]);

    // Calculate pagination information.
    const totalPages = Math.ceil(totalBooks / limit);

    // Hide the internal cover storage key and expose its API URL.
    const adminBooks = books.map(({ coverImageKey, ...book }) => ({
      ...book,
      coverImageUrl: coverImageKey ? `/api/books/${book.id}/cover` : null,
    }));

    res.status(200).json({
      success: true,
      data: {
        books: adminBooks,
        pagination: {
          page,
          limit,
          totalBooks,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// Publish a draft book after verifying its stored file.
export const publishBook = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = res.locals.validated.params as z.infer<typeof bookIdSchema>;

    const book = await prisma.book.findFirst({
      where: {
        id,
        archivedAt: null,
        deletedAt: null,
      },
      select: {
        id: true,
        status: true,
        fileKey: true,
        fileFormat: true,
      },
    });

    if (!book) {
      throw new AppError("Book not found.", 404);
    }

    if (book.status !== "DRAFT") {
      throw new AppError("Only draft books can be published.", 409);
    }

    if (!book.fileKey || !book.fileFormat) {
      throw new AppError(
        "A valid book file is required before publishing.",
        409,
      );
    }

    const fileExists = await storage.exists(book.fileKey);

    if (!fileExists) {
      throw new AppError(
        "The stored book file is missing. Upload the file again before publishing.",
        409,
      );
    }

    const result = await prisma.book.updateMany({
      where: {
        id: book.id,
        status: "DRAFT",
        fileKey: book.fileKey,
        fileFormat: book.fileFormat,
        archivedAt: null,
        deletedAt: null,
      },
      data: {
        status: "PUBLISHED",
        publishedAt: new Date(),
        updatedById: req.user!.id,
      },
    });

    if (result.count === 0) {
      throw new AppError(
        "The book changed before it could be published. Refresh and try again.",
        409,
      );
    }

    res.status(200).json({
      success: true,
      message: "Book published successfully.",
    });
  } catch (error) {
    next(error);
  }
};

// Unpublish a published book and return it to draft status.
export const unpublishBook = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = res.locals.validated.params as z.infer<typeof bookIdSchema>;

    const result = await prisma.book.updateMany({
      where: {
        id,
        status: "PUBLISHED",
        archivedAt: null,
        deletedAt: null,
      },
      data: {
        status: "DRAFT",
        publishedAt: null,
        updatedById: req.user!.id,
      },
    });

    if (result.count === 0) {
      const book = await prisma.book.findFirst({
        where: {
          id,
          archivedAt: null,
          deletedAt: null,
        },
        select: {
          id: true,
        },
      });

      if (!book) {
        throw new AppError("Book not found.", 404);
      }

      throw new AppError("Only published books can be unpublished.", 409);
    }

    res.status(200).json({
      success: true,
      message: "Book unpublished successfully.",
    });
  } catch (error) {
    next(error);
  }
};

// Update book metadata and author relationships (administrators only).
export const updateBook = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = res.locals.validated.params as z.infer<typeof bookIdSchema>;

    const update = res.locals.validated.body as z.infer<
      typeof bookUpdateSchema
    >;

    const { authorIds, ...bookData } = update;

    // Reject duplicate author IDs before updating relationships.
    if (
      authorIds !== undefined &&
      new Set(authorIds).size !== authorIds.length
    ) {
      throw new AppError("Duplicate author IDs are not allowed.", 400);
    }

    // Verify the requested category exists.
    if (bookData.categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: bookData.categoryId },
        select: { id: true },
      });

      if (!category) {
        throw new AppError("Category not found.", 404);
      }
    }

    // Verify every requested author exists.
    if (authorIds && authorIds.length > 0) {
      const authors = await prisma.author.findMany({
        where: { id: { in: authorIds } },
        select: { id: true },
      });

      if (authors.length !== authorIds.length) {
        throw new AppError("One or more authors were not found.", 404);
      }
    }

    // Only active books can be edited.
    const book = await prisma.book.findFirst({
      where: {
        id,
        archivedAt: null,
        deletedAt: null,
      },
      select: { id: true },
    });

    if (!book) {
      throw new AppError("Book not found.", 404);
    }

    try {
      // Update metadata and author relationships atomically.
      await prisma.$transaction(async (tx) => {
        const result = await tx.book.updateMany({
          where: {
            id,
            archivedAt: null,
            deletedAt: null,
          },
          data: {
            ...bookData,
            updatedById: req.user!.id,
          },
        });

        if (result.count === 0) {
          throw new AppError(
            "The book changed before it could be updated. Refresh and try again.",
            409,
          );
        }

        // Omitted authorIds means preserve existing authors.
        if (authorIds !== undefined) {
          await tx.bookAuthor.deleteMany({
            where: { bookId: id },
          });

          if (authorIds.length > 0) {
            await tx.bookAuthor.createMany({
              data: authorIds.map((authorId) => ({
                bookId: id,
                authorId,
              })),
            });
          }
        }
      });
    } catch (error) {
      // Return a clear conflict when the ISBN is already assigned.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002" &&
        Array.isArray(error.meta?.target) &&
        error.meta.target.includes("isbn")
      ) {
        throw new AppError("A book with this ISBN already exists.", 409);
      }

      throw error;
    }

    res.status(200).json({
      success: true,
      message: "Book updated successfully.",
    });
  } catch (error) {
    next(error);
  }
};

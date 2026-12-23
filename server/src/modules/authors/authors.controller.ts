import type { Request, Response, NextFunction } from "express";
import { prisma } from "../../config/prisma.js";
import AppError from "../../utils/app-error.js";
import { Prisma } from "../../generated/prisma/client.js";
import { authorCreateSchema } from "./authors.schema.js";

// Find an author using the same normalization as the database unique index.
const findAuthorByNormalizedName = (name: string) =>
  prisma.$queryRaw<Array<{ id: string; name: string }>>(Prisma.sql`
    SELECT "id", "name"
    FROM "authors"
    WHERE LOWER(BTRIM("name")) = LOWER(BTRIM(${name}))
    LIMIT 1
  `);

export const getAuthors = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const authors = await prisma.author.findMany({
      select: {
        id: true,
        name: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    res.status(200).json({
      success: true,
      data: authors,
    });
  } catch (error) {
    next(error);
  }
};

// Create an author or reuse an existing normalized name.
export const createAuthor = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const parsed = authorCreateSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message ?? "Invalid author details.",
        400,
      );
    }

    const { name, biography } = parsed.data;

    // Reuse an existing author with the same normalized name.
    const [existingAuthor] = await findAuthorByNormalizedName(name);

    if (existingAuthor) {
      res.status(200).json({
        success: true,
        data: existingAuthor,
        message: "Existing author selected.",
      });
      return;
    }

    try {
      const author = await prisma.author.create({
        data: {
          name,
          biography,
        },
        select: {
          id: true,
          name: true,
        },
      });

      res.status(201).json({
        success: true,
        data: author,
        message: "Author created successfully.",
      });
    } catch (error) {
      // Handle a concurrent request that created the same author.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const [author] = await findAuthorByNormalizedName(name);

        if (author) {
          res.status(200).json({
            success: true,
            data: author,
            message: "Existing author selected.",
          });
          return;
        }
      }

      throw error;
    }
  } catch (error) {
    next(error);
  }
};

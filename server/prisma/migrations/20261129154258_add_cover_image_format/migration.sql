-- CreateEnum
CREATE TYPE "CoverImageFormat" AS ENUM ('JPEG', 'PNG', 'WEBP');

-- AlterTable
ALTER TABLE "books" ADD COLUMN     "cover_image_format" "CoverImageFormat";

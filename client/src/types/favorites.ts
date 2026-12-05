import type { BookAuthor, BookCategory } from "./books";

// A book returned by the Favorites API.
// This intentionally excludes catalog-only fields such as hasDownloadableFile.
export interface FavoriteBook {
  id: string;
  title: string;
  description: string | null;
  isbn: string | null;
  originalPublishedAt: string | null;
  coverImageUrl: string | null;
  category: BookCategory;
  authors: BookAuthor[];
}

// A favorite record returned by the backend.
export interface Favorite {
  createdAt: string;
  book: FavoriteBook;
}

// The data returned by GET /api/favorites.
export interface FavoritesData {
  favorites: Favorite[];
}

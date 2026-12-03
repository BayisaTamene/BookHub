export interface BookAuthor {
  author: {
    id: string;
    name: string;
  };
}

export interface BookCategory {
  id: string;
  name: string;
  slug: string;
}

export interface Book {
  id: string;
  title: string;
  description: string | null;
  isbn: string | null;
  originalPublishedAt: string | null;
  coverImageKey: string | null;
  hasDownloadableFile: boolean;
  category: BookCategory;
  authors: BookAuthor[];
}

export interface BookDetails extends Book {
  fileFormat: "PDF" | "EPUB" | null;
}
export interface BooksPagination {
  page: number;
  limit: number;
  totalBooks: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface BooksData {
  books: Book[];
  pagination: BooksPagination;
}

// Represents a book returned by the administrator catalog endpoint.
export interface AdminBook {
  id: string;
  title: string;
  description: string | null;
  isbn: string | null;
  originalPublishedAt: string | null;
  status: "DRAFT" | "PUBLISHED";
  publishedAt: string | null;
  fileFormat: "PDF" | "EPUB" | null;
  createdAt: string;
  updatedAt: string;
  coverImageUrl: string | null;
  category: BookCategory;
  authors: BookAuthor[];
}

// Contains the administrator catalog and its pagination information.
export interface AdminBooksData {
  books: AdminBook[];
  pagination: BooksPagination;
}

import { api } from "../lib/api";
import type { ApiSuccess } from "../types/api";
import type {
  ReadingProgressResponse,
  UpdateReadingProgressInput,
  UpdateReadingProgressResponse,
} from "../types/readingProgress";

// Retrieve the authenticated user's reading progress for a book.
export function getReadingProgress(
  bookId: string,
): Promise<ApiSuccess<ReadingProgressResponse>> {
  return api.get(`/reading-progress/${encodeURIComponent(bookId)}`);
}

// Save or update the authenticated user's reading position.
export function saveReadingProgress(
  bookId: string,
  input: UpdateReadingProgressInput,
): Promise<ApiSuccess<UpdateReadingProgressResponse>> {
  return api.put(`/reading-progress/${encodeURIComponent(bookId)}`, input);
}

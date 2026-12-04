// Represents the reading position saved for one book.
export interface ReadingProgress {
  currentPage: number | null;
  currentCfi: string | null;
  updatedAt: string;
}

// Data accepted when saving reading progress.
export type UpdateReadingProgressInput =
  { currentPage: number } | { currentCfi: string };

// Response returned by the GET reading-progress endpoint.
export interface ReadingProgressResponse {
  progress: ReadingProgress | null;
}

// Response returned by the PUT reading-progress endpoint.
export interface UpdateReadingProgressResponse {
  progress: ReadingProgress;
}

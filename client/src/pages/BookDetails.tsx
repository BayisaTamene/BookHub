import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

import { ApiError } from "../lib/api";
import { getBookById } from "../lib/books";
import type { BookDetails } from "../types/books";
import FavoriteButton from "../components/FavoriteButton";

// Describes a book-loading error and whether retrying can help.
interface BookLoadError {
  title: string;
  message: string;
  retryable: boolean;
}

function BookDetailsPage() {
  const { id } = useParams();

  const [book, setBook] = useState<BookDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<BookLoadError | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // Fetch book details whenever the ID changes or the user retries.
  useEffect(() => {
    if (!id) {
      setBook(null);
      setError({
        title: "Invalid Book ID",
        message: "The supplied book ID is invalid.",
        retryable: false,
      });
      setLoading(false);
      return;
    }

    const bookId = id;
    let cancelled = false;

    async function fetchBook() {
      setLoading(true);
      setError(null);
      setBook(null);

      try {
        const response = await getBookById(bookId);

        if (!cancelled) {
          setBook(response.data.book);
        }
      } catch (err) {
        if (cancelled) return;

        if (err instanceof ApiError && err.status === 404) {
          setError({
            title: "Book Not Found",
            message: "The book you are looking for does not exist.",
            retryable: false,
          });
        } else if (err instanceof ApiError && err.status === 400) {
          setError({
            title: "Invalid Book ID",
            message: "The supplied book ID is invalid.",
            retryable: false,
          });
        } else {
          setError({
            title: "Unable to Load Book",
            message: "Unable to load this book. Please try again later.",
            retryable: true,
          });
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchBook();

    // Prevent an outdated request from updating the current page.
    return () => {
      cancelled = true;
    };
  }, [id, retryCount]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6 dark:bg-slate-950">
        <p role="status" className="text-gray-600 dark:text-slate-300">
          Loading book details...
        </p>
      </main>
    );
  }

  if (error || !book) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6 dark:bg-slate-950">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-slate-100">
            {error?.title ?? "Unable to Load Book"}
          </h1>

          <p role="alert" className="mt-3 text-gray-600 dark:text-slate-300">
            {error?.message ?? "The requested book could not be found."}
          </p>

          {error?.retryable && (
            <button
              type="button"
              onClick={() => setRetryCount((current) => current + 1)}
              className="mt-6 rounded-lg bg-blue-600 px-5 py-3 text-white transition hover:bg-blue-700"
            >
              Retry
            </button>
          )}

          <Link
            to="/explore"
            className="mt-6 inline-block rounded-lg border border-gray-300 px-5 py-3 text-gray-700 transition hover:bg-gray-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Back to Explore
          </Link>
        </div>
      </main>
    );
  }

  const authors = book.authors.map((item) => item.author.name).join(", ");

  const publishedDate = book.originalPublishedAt
    ? new Date(book.originalPublishedAt).toLocaleDateString()
    : "Not available";

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 sm:py-10 lg:py-12 dark:bg-slate-950">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/explore"
          className="mb-8 inline-block text-sm font-medium text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
        >
          &larr; Back to Explore
        </Link>

        <div className="grid grid-cols-1 gap-8 rounded-2xl bg-white p-4 shadow-sm sm:gap-10 sm:p-8 md:grid-cols-2 dark:border dark:border-slate-700 dark:bg-slate-900">
          <div className="flex min-h-72 items-center justify-center overflow-hidden rounded-xl bg-gray-100 sm:min-h-96 dark:bg-slate-800">
            {book.coverImageUrl ? (
              <img
                src={book.coverImageUrl}
                alt={`Cover of ${book.title}`}
                className="h-full max-h-[500px] w-full object-contain"
              />
            ) : (
              <span className="px-6 text-center text-3xl font-bold text-gray-800 dark:text-slate-100">
                {book.title}
              </span>
            )}
          </div>

          <div>
            <span className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              {book.category.name}
            </span>

            <div className="mt-3 flex items-start justify-between gap-4">
              <h1 className="min-w-0 break-words text-2xl font-bold text-gray-900 sm:text-3xl dark:text-slate-100">
                {book.title}
              </h1>

              <FavoriteButton bookId={book.id} />
            </div>

            <p className="mt-3 text-lg text-gray-600 dark:text-slate-300">
              By {authors || "Unknown author"}
            </p>

            <p className="mt-8 leading-7 text-gray-700 dark:text-slate-300">
              {book.description || "No description available."}
            </p>

            <div className="mt-8 space-y-3 border-t border-gray-200 pt-6 dark:border-slate-700">
              <p className="text-gray-700 dark:text-slate-300">
                <span className="font-semibold">Originally published:</span>{" "}
                {publishedDate}
              </p>

              <p className="text-gray-700 dark:text-slate-300">
                <span className="font-semibold">ISBN:</span>{" "}
                {book.isbn || "Not available"}
              </p>

              <p className="text-gray-700 dark:text-slate-300">
                <span className="font-semibold">Author:</span>{" "}
                {authors || "Unknown author"}
              </p>
            </div>

            {/* Show reading and download actions only when a file is available. */}
            {book.hasDownloadableFile && (
              <div className="mt-8 flex flex-wrap gap-3">
                {/* Only PDF books use the PDF reader. */}
                {book.fileFormat === "PDF" && (
                  <Link
                    to={`/books/${book.id}/read`}
                    className="inline-flex flex-1 items-center justify-center rounded-lg bg-blue-600 px-3 py-3 text-center text-sm font-medium text-white hover:bg-blue-700 sm:flex-none sm:px-5"
                  >
                    Read Book
                  </Link>
                )}

                {/* EPUB books use the separate EPUB reader. */}
                {book.fileFormat === "EPUB" && (
                  <Link
                    to={`/books/${book.id}/read/epub`}
                    className="inline-flex flex-1 items-center justify-center rounded-lg bg-blue-600 px-3 py-3 text-center text-sm font-medium text-white hover:bg-blue-700 sm:flex-none sm:px-5"
                  >
                    Read Book
                  </Link>
                )}

                {/* Preserve the existing download functionality. */}
                <a
                  href={`/api/books/${book.id}/download`}
                  className="inline-flex flex-1 items-center justify-center rounded-lg bg-gray-200 px-3 py-3 text-center text-sm font-medium text-gray-900 hover:bg-gray-300 sm:flex-none sm:px-5 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
                >
                  Download Book
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default BookDetailsPage;

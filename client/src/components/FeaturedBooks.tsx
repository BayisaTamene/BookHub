import { useEffect, useState } from "react";
import { Link } from "react-router";

import CatalogBookCard from "./CatalogBookCard";
import { getBooks } from "../lib/books";

import type { Book } from "../types/books";

function FeaturedBooks() {
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchBooks() {
      try {
        setIsLoading(true);
        setError("");

        const response = await getBooks({
          page: 1,
          limit: 8,
        });

        if (active) {
          setBooks(response.data.books);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load recently added books.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    fetchBooks();

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="bg-white px-4 py-12 dark:bg-slate-900 sm:px-6 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-sm font-semibold uppercase tracking-wider text-blue-600">
              Fresh additions to our library
            </span>

            <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">
              Recently Added Books
            </h2>

            <p className="mt-3 max-w-xl text-slate-600 dark:text-slate-300">
              Discover the latest books added to the BookHub library.
            </p>
          </div>

          <Link
            to="/explore"
            className="font-semibold text-blue-600 transition hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
          >
            View all books →
          </Link>
        </div>

        {isLoading ? (
          <p className="py-12 text-center text-gray-500 dark:text-slate-400">
            Loading recently added books...
          </p>
        ) : error ? (
          <p className="py-12 text-center text-red-600 dark:text-red-400">
            {error}
          </p>
        ) : books.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {books.map((book) => (
              <CatalogBookCard key={book.id} book={book} />
            ))}
          </div>
        ) : (
          <p className="py-12 text-center text-gray-500 dark:text-slate-400">
            No published books are available yet.
          </p>
        )}
      </div>
    </section>
  );
}

export default FeaturedBooks;

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";

import CatalogBookCard from "../components/CatalogBookCard";
import { getBooks } from "../lib/books";
import { getCategories } from "../lib/categories";

import type { BooksData } from "../types/books";
import type { Category } from "../types/categories";

function ExplorePage() {
  const [searchParams] = useSearchParams();

  // Search and category filter state.
  const [searchTerm, setSearchTerm] = useState(
    () => searchParams.get("q") ?? "",
  );
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(
    () => searchParams.get("category") ?? "",
  );

  // Catalog data and pagination state.
  const [booksData, setBooksData] = useState<BooksData | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [page, setPage] = useState(1);
  const [reloadBooks, setReloadBooks] = useState(0);

  // Loading and error states.
  const [isLoading, setIsLoading] = useState(true);
  const [isCategoriesLoading, setIsCategoriesLoading] = useState(true);
  const [error, setError] = useState("");
  const [categoryError, setCategoryError] = useState("");

  // Wait 300 milliseconds after typing before updating the search query.
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  // Reset pagination when the search or category filter changes.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedCategory]);

  // Fetch categories and allow retrying if the request fails.
  const loadCategories = useCallback(
    async (isActive: () => boolean = () => true) => {
      setIsCategoriesLoading(true);
      setCategoryError("");

      try {
        const response = await getCategories();

        if (isActive()) {
          setCategories(response.data);
        }
      } catch (err) {
        if (isActive()) {
          setCategoryError(
            err instanceof Error ? err.message : "Failed to load categories.",
          );
        }
      } finally {
        if (isActive()) {
          setIsCategoriesLoading(false);
        }
      }
    },
    [],
  );

  // Fetch categories when the page opens.
  useEffect(() => {
    let active = true;

    void loadCategories(() => active);

    return () => {
      active = false;
    };
  }, [loadCategories]);

  // Fetch books whenever the page, category, search, or retry changes.
  useEffect(() => {
    let active = true;

    async function fetchBooks() {
      setIsLoading(true);
      setError("");

      try {
        const response = await getBooks({
          page,
          limit: 12,
          category: selectedCategory || undefined,
          search: debouncedSearch || undefined,
        });

        if (active) {
          setBooksData(response.data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load books.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void fetchBooks();

    return () => {
      active = false;
    };
  }, [page, selectedCategory, debouncedSearch, reloadBooks]);

  // Retry book loading without changing the current filters or page.
  function handleRetryBooks() {
    setReloadBooks((current) => current + 1);
  }

  const books = booksData?.books ?? [];
  const pagination = booksData?.pagination;

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 sm:py-10 lg:py-12 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl">
        {/* Page Heading */}
        <div className="mb-10">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-slate-100">
            Explore Books
          </h1>

          <p className="mt-2 text-gray-600 dark:text-slate-300">
            Discover books and find your next great read.
          </p>
        </div>

        {/* Search and Category Filters */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search by title, description, or author..."
            className="min-w-0 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-blue-400 dark:focus:ring-blue-900"
          />

          <select
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
            disabled={isCategoriesLoading}
            className="min-w-0 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-blue-400"
          >
            <option value="">
              {isCategoriesLoading ? "Loading categories..." : "All Categories"}
            </option>

            {categories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        {/* Category Loading Error and Retry */}
        {categoryError && (
          <div className="mb-6 flex items-center justify-between gap-4">
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              Could not load categories: {categoryError}
            </p>

            <button
              type="button"
              onClick={() => void loadCategories()}
              disabled={isCategoriesLoading}
              className="shrink-0 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {isCategoriesLoading ? "Retrying..." : "Retry"}
            </button>
          </div>
        )}

        {/* Books Count: show only results from a successful current request. */}
        {!isLoading && !error && pagination && (
          <p className="mb-6 text-sm text-gray-600 dark:text-slate-300">
            Showing {books.length} of {pagination.totalBooks} books
          </p>
        )}

        {/* Books Loading State */}
        {isLoading ? (
          <p
            role="status"
            className="py-12 text-center text-gray-500 dark:text-slate-400"
          >
            Loading books...
          </p>
        ) : error ? (
          /* Books Error State and Retry */
          <div className="py-12 text-center">
            <p role="alert" className="text-red-600 dark:text-red-400">
              Could not load books: {error}
            </p>

            <button
              type="button"
              onClick={handleRetryBooks}
              className="mt-4 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Retry
            </button>
          </div>
        ) : books.length > 0 ? (
          <>
            {/* Books Grid */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {books.map((book) => (
                <CatalogBookCard key={book.id} book={book} />
              ))}
            </div>

            {/* Pagination Controls */}
            {pagination && pagination.totalPages > 1 && (
              <div className="mt-10 flex flex-wrap items-center justify-center gap-3 sm:gap-6">
                <button
                  type="button"
                  onClick={() => setPage((currentPage) => currentPage - 1)}
                  disabled={!pagination.hasPreviousPage || isLoading}
                  className="rounded-lg border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Previous
                </button>

                <p className="text-sm text-gray-600 dark:text-slate-300">
                  Page {pagination.page} of {pagination.totalPages}
                </p>

                <button
                  type="button"
                  onClick={() => setPage((currentPage) => currentPage + 1)}
                  disabled={!pagination.hasNextPage || isLoading}
                  className="rounded-lg border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Next
                </button>
              </div>
            )}
          </>
        ) : (
          /* Empty State */
          <p className="py-12 text-center text-gray-500 dark:text-slate-400">
            No books found. Try another search or category.
          </p>
        )}
      </div>
    </main>
  );
}

export default ExplorePage;

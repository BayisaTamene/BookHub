import { useEffect, useState } from "react";

import { getAdminBooks, publishBook, unpublishBook } from "../lib/books";
import { getCategories } from "../lib/categories";
import ConfirmDialog from "../components/ConfirmDialog";
import useAutoDismiss from "../hooks/useAutoDismiss";

import type { AdminBooksData } from "../types/books";
import type { Category } from "../types/categories";

function AdminBooksPage() {
  // Search and category filter state.
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  // Book catalog and pagination state.
  const [booksData, setBooksData] = useState<AdminBooksData | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [page, setPage] = useState(1);

  // Loading and error states.
  const [isLoading, setIsLoading] = useState(true);
  const [isCategoriesLoading, setIsCategoriesLoading] = useState(true);
  const [error, setError] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [refreshWarning, setRefreshWarning] = useState("");

  // Automatically dismiss publication success messages after five seconds.
  useAutoDismiss(successMessage, setSuccessMessage);
  useAutoDismiss(refreshWarning, setRefreshWarning);

  // Tracks which book is currently being published or unpublished.
  const [processingBookId, setProcessingBookId] = useState<string | null>(null);

  // Stores the book selected for publication changes and the intended action.
  // The confirmation dialog uses this information to determine what to display and execute.
  const [selectedBook, setSelectedBook] = useState<{
    id: string;
    action: "publish" | "unpublish";
  } | null>(null);

  // Delay search requests until the administrator stops typing.
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  // Reset pagination when filters change.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedCategory]);

  // Load available categories.
  useEffect(() => {
    let active = true;

    async function fetchCategories() {
      try {
        const response = await getCategories();

        if (active) {
          setCategories(response.data);
        }
      } catch (err) {
        if (active) {
          setCategoryError(
            err instanceof Error ? err.message : "Failed to load categories.",
          );
        }
      } finally {
        if (active) {
          setIsCategoriesLoading(false);
        }
      }
    }

    void fetchCategories();

    return () => {
      active = false;
    };
  }, []);

  // Fetch administrator books whenever the filters or page change.
  useEffect(() => {
    let active = true;

    async function fetchBooks() {
      try {
        setIsLoading(true);
        setError("");

        const response = await getAdminBooks({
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
  }, [page, selectedCategory, debouncedSearch]);

  // Publish or unpublish a book.
  // Opens the confirmation dialog before changing a book's publication status.
  function handlePublicationChange(
    id: string,
    currentStatus: "DRAFT" | "PUBLISHED",
  ) {
    // Determine the intended action from the book's current status.
    const action = currentStatus === "DRAFT" ? "publish" : "unpublish";

    // Store the selected book and action for the confirmation dialog.
    setSelectedBook({ id, action });
  }

  // Executes the publication change after the administrator confirms.
  async function confirmPublicationChange() {
    // Stop if no book has been selected for a publication change.
    if (!selectedBook) return;

    const { id, action } = selectedBook;
    const isPublishing = action === "publish";

    // Track the ongoing request and clear previous feedback.
    setProcessingBookId(id);
    setActionError("");
    setSuccessMessage("");
    setRefreshWarning("");

    try {
      // Perform the publication change.
      const response = isPublishing
        ? await publishBook(id)
        : await unpublishBook(id);

      // The publication change succeeded, so close the dialog.
      setSelectedBook(null);
      setSuccessMessage(response.message);

      // Refresh the list separately because the mutation has already succeeded.
      try {
        const updatedData = await getAdminBooks({
          page,
          limit: 12,
          category: selectedCategory || undefined,
          search: debouncedSearch || undefined,
        });

        setBooksData(updatedData.data);
      } catch {
        // Do not report a successful publication as a failed operation.
        setRefreshWarning(
          "The publication status changed, but the book list could not be refreshed. Please reload the page.",
        );
      }
    } catch (err) {
      // Keep the dialog available only when the publication request fails.
      setActionError(
        err instanceof Error
          ? err.message
          : "The publication status could not be changed.",
      );
    } finally {
      // Clear the processing state regardless of the request outcome.
      setProcessingBookId(null);
    }
  }

  const books = booksData?.books ?? [];
  const pagination = booksData?.pagination;

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <div className="mx-auto max-w-7xl">
        {/* Page heading */}
        <div className="mb-8">
          <h1 className="break-words text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Manage Books
          </h1>

          <p className="mt-2 text-gray-600">
            Review uploaded books and manage their publication status.
          </p>
        </div>

        {/* Search and category filters */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search by title, description, or author..."
            className="min-w-0 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <select
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
            disabled={isCategoriesLoading}
            className="min-w-0 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 disabled:opacity-60"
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

        {categoryError && (
          <p role="alert" className="mb-4 text-sm text-red-600">
            Could not load categories: {categoryError}
          </p>
        )}
        {refreshWarning && (
          <p role="alert" className="mb-4 text-sm text-amber-700">
            {refreshWarning}
          </p>
        )}
        {successMessage && (
          <p role="status" className="mb-4 text-sm text-green-700">
            {successMessage}
          </p>
        )}

        {pagination && (
          <p className="mb-4 text-sm text-gray-600">
            Showing {books.length} of {pagination.totalBooks} books
          </p>
        )}

        {/* Book management table */}
        {isLoading ? (
          <p className="py-12 text-center text-gray-500">Loading books...</p>
        ) : error ? (
          <p role="alert" className="py-12 text-center text-red-600">
            {error}
          </p>
        ) : books.length === 0 ? (
          <p className="py-12 text-center text-gray-500">
            No books found. Try another search or category.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-gray-100 text-gray-700">
                <tr>
                  <th className="px-5 py-4 font-semibold">Book</th>
                  <th className="px-5 py-4 font-semibold">Category</th>
                  <th className="px-5 py-4 font-semibold">Format</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 font-semibold">Published At</th>
                  <th className="px-5 py-4 font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-200">
                {books.map((book) => {
                  const isProcessing = processingBookId === book.id;

                  return (
                    <tr key={book.id} className="hover:bg-gray-50">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {book.coverImageUrl ? (
                            <img
                              src={book.coverImageUrl}
                              alt={`${book.title} cover`}
                              className="h-16 w-12 rounded object-cover"
                            />
                          ) : (
                            <div className="flex h-16 w-12 items-center justify-center rounded bg-gray-100 text-xs text-gray-400">
                              No cover
                            </div>
                          )}

                          <div>
                            <p className="font-semibold text-gray-900">
                              {book.title}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              {book.authors.length > 0
                                ? book.authors
                                    .map((item) => item.author.name)
                                    .join(", ")
                                : "No authors"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {book.category.name}
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {book.fileFormat ?? "Unavailable"}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            book.status === "PUBLISHED"
                              ? "bg-green-100 text-green-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {book.status}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {book.publishedAt
                          ? new Date(book.publishedAt).toLocaleDateString()
                          : "Not published"}
                      </td>

                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() =>
                            handlePublicationChange(book.id, book.status)
                          }
                          disabled={processingBookId !== null}
                          className={`rounded-lg px-4 py-2 text-xs font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                            book.status === "DRAFT"
                              ? "bg-blue-600 hover:bg-blue-700"
                              : "bg-red-600 hover:bg-red-700"
                          }`}
                        >
                          {isProcessing
                            ? "Processing..."
                            : book.status === "DRAFT"
                              ? "Publish"
                              : "Unpublish"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!isLoading && !error && pagination && pagination.totalPages > 1 && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-6">
            <button
              type="button"
              onClick={() => setPage((current) => current - 1)}
              disabled={!pagination.hasPreviousPage}
              className="rounded-lg border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>

            <p className="text-sm text-gray-600">
              Page {pagination.page} of {pagination.totalPages}
            </p>

            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              disabled={!pagination.hasNextPage}
              className="rounded-lg border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Confirmation dialog for publishing and unpublishing books. */}
      <ConfirmDialog
        isOpen={selectedBook !== null}
        title={
          selectedBook?.action === "publish"
            ? "Confirm Publication"
            : "Confirm Unpublication"
        }
        message={
          selectedBook?.action === "publish"
            ? "Are you sure you want to publish this book? It will become available to readers."
            : "Are you sure you want to unpublish this book? It will no longer be available in the public catalog."
        }
        confirmLabel={
          selectedBook?.action === "publish" ? "Publish Book" : "Unpublish Book"
        }
        confirmVariant={
          selectedBook?.action === "publish" ? "primary" : "danger"
        }
        isConfirming={processingBookId !== null}
        error={actionError}
        onConfirm={confirmPublicationChange}
        onCancel={() => setSelectedBook(null)}
      />
    </main>
  );
}

export default AdminBooksPage;

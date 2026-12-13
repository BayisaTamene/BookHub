import { useCallback, useEffect, useState, type FormEvent } from "react";

import { getCategories } from "../lib/categories";
import { uploadBook } from "../lib/books";
import type { Category } from "../types/categories";
import useAutoDismiss from "../hooks/useAutoDismiss";

function AdminUploadBookPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryError, setCategoryError] = useState("");
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [bookFile, setBookFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);

  const [successMessage, setSuccessMessage] = useState("");

  // Automatically dismiss upload success messages after five seconds.
  useAutoDismiss(successMessage, setSuccessMessage);

  const [errorMessage, setErrorMessage] = useState("");

  // Load categories and allow retrying if the request fails.
  const loadCategories = useCallback(async () => {
    setIsLoadingCategories(true);
    setCategoryError("");

    try {
      const response = await getCategories();
      setCategories(response.data);
    } catch (error) {
      setCategoryError(
        error instanceof Error ? error.message : "Failed to load categories.",
      );
    } finally {
      setIsLoadingCategories(false);
    }
  }, []);

  // Load categories when the page opens.
  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    setErrorMessage("");
    setSuccessMessage("");

    if (!bookFile) {
      setErrorMessage("Please select a PDF or EPUB book file.");
      return;
    }

    // Check the book file extension and size before uploading.
    const bookName = bookFile.name.toLowerCase();

    if (!bookName.endsWith(".pdf") && !bookName.endsWith(".epub")) {
      setErrorMessage("Only PDF and EPUB files are allowed.");
      return;
    }

    if (bookFile.size > 80 * 1024 * 1024) {
      setErrorMessage("The book file must not exceed 80 MB.");
      return;
    }

    // Validate the optional cover image.
    if (coverFile) {
      const coverName = coverFile.name.toLowerCase();
      const allowedCoverExtensions = [".jpg", ".jpeg", ".png", ".webp"];

      if (
        !allowedCoverExtensions.some((extension) =>
          coverName.endsWith(extension),
        )
      ) {
        setErrorMessage("Cover images must be JPEG, PNG, or WebP.");
        return;
      }

      if (coverFile.size > 8 * 1024 * 1024) {
        setErrorMessage("The cover image must not exceed 8 MB.");
        return;
      }
    }

    const form = event.currentTarget;
    const formData = new FormData(form);

    setIsSubmitting(true);

    try {
      const response = await uploadBook(formData);

      setSuccessMessage(
        response.message || "Book uploaded successfully as a draft.",
      );

      form.reset();
      setBookFile(null);
      setCoverFile(null);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Book upload failed. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8">
          <h1 className="break-words text-2xl font-bold text-gray-900 sm:text-3xl">
            Upload a Book
          </h1>

          <p className="mt-2 text-gray-600">
            Add a new book to the BookHub catalog.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl bg-white p-5 shadow-sm sm:p-8"
        >
          {/* Book title */}
          <div>
            <label
              htmlFor="title"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Book Title *
            </label>

            <input
              id="title"
              name="title"
              type="text"
              maxLength={255}
              required
              placeholder="Enter the book title"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Category selection */}
          <div>
            <label
              htmlFor="categoryId"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Category *
            </label>

            <select
              id="categoryId"
              name="categoryId"
              required
              disabled={isLoadingCategories || categories.length === 0}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-100"
            >
              <option value="">
                {isLoadingCategories
                  ? "Loading categories..."
                  : categories.length === 0
                    ? "No categories available"
                    : "Select a category"}
              </option>

              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {categoryError && (
              <div className="mt-2 flex items-center justify-between gap-4">
                <p role="alert" className="text-sm text-red-600">
                  Could not load categories: {categoryError}
                </p>

                <button
                  type="button"
                  onClick={() => void loadCategories()}
                  disabled={isLoadingCategories}
                  className="shrink-0 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLoadingCategories ? "Retrying..." : "Retry"}
                </button>
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="description"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Description
            </label>

            <textarea
              id="description"
              name="description"
              rows={5}
              placeholder="Enter a description of the book"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* ISBN */}
          <div>
            <label
              htmlFor="isbn"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              ISBN
            </label>

            <input
              id="isbn"
              name="isbn"
              type="text"
              maxLength={20}
              placeholder="Enter the book ISBN (optional)"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Book file */}
          <div>
            <label
              htmlFor="bookFile"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Book File (PDF or EPUB) *
            </label>

            <input
              id="bookFile"
              name="bookFile"
              type="file"
              accept=".pdf,.epub,application/pdf,application/epub+zip"
              required
              onChange={(event) => setBookFile(event.target.files?.[0] ?? null)}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm"
            />

            <p className="mt-2 text-xs text-gray-500">
              Maximum file size: 80 MB.
            </p>
          </div>

          {/* Optional cover image */}
          <div>
            <label
              htmlFor="coverImage"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Cover Image (Optional)
            </label>

            <input
              id="coverImage"
              name="coverImage"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(event) =>
                setCoverFile(event.target.files?.[0] ?? null)
              }
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm"
            />

            <p className="mt-2 text-xs text-gray-500">
              JPEG, PNG, or WebP. Maximum size: 8 MB.
            </p>
          </div>

          {/* Feedback messages */}
          {errorMessage && (
            <p role="alert" className="text-sm text-red-600">
              {errorMessage}
            </p>
          )}

          {successMessage && (
            <p role="status" className="text-sm text-green-600">
              {successMessage}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={
              isSubmitting || isLoadingCategories || categories.length === 0
            }
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Uploading Book..." : "Upload Book"}
          </button>
        </form>
      </div>
    </main>
  );
}

export default AdminUploadBookPage;

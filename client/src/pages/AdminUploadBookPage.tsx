import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlignLeft,
  Barcode,
  BookPlus,
  BookText,
  FileUp,
  ImagePlus,
  Paperclip,
  Tags,
  Upload,
  UserPlus,
} from "lucide-react";

import { getCategories } from "../lib/categories";
import { uploadBook } from "../lib/books";
import { createAuthor, getAuthors } from "../lib/authors";
import type { Category } from "../types/categories";
import type { Author } from "../types/authors";
import useAutoDismiss from "../hooks/useAutoDismiss";

function AdminUploadBookPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [authorError, setAuthorError] = useState("");
  const [isLoadingAuthors, setIsLoadingAuthors] = useState(true);
  const [selectedAuthorIds, setSelectedAuthorIds] = useState<string[]>([]);
  const [newAuthorName, setNewAuthorName] = useState("");
  const [newAuthorBiography, setNewAuthorBiography] = useState("");
  const [isCreatingAuthor, setIsCreatingAuthor] = useState(false);
  const [createAuthorError, setCreateAuthorError] = useState("");
  const [authorMessage, setAuthorMessage] = useState("");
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

  // Load authors and allow retrying if the request fails.
  const loadAuthors = useCallback(async () => {
    setIsLoadingAuthors(true);
    setAuthorError("");

    try {
      const response = await getAuthors();
      setAuthors(response.data);
    } catch (error) {
      setAuthorError(
        error instanceof Error ? error.message : "Failed to load authors.",
      );
    } finally {
      setIsLoadingAuthors(false);
    }
  }, []);

  // Create an author or reuse an existing author, then select it.
  async function handleCreateAuthor() {
    const name = newAuthorName.trim();

    if (!name) {
      setCreateAuthorError("Please enter the author's name.");
      return;
    }

    if (isCreatingAuthor) return;

    setIsCreatingAuthor(true);
    setCreateAuthorError("");
    setAuthorMessage("");

    try {
      const response = await createAuthor({
        name,
        biography: newAuthorBiography.trim() || undefined,
      });

      const author = response.data;

      // Add the author to the list without creating a duplicate entry.
      setAuthors((currentAuthors) =>
        currentAuthors.some((item) => item.id === author.id)
          ? currentAuthors
          : [...currentAuthors, author].sort((a, b) =>
              a.name.localeCompare(b.name),
            ),
      );

      // Automatically select the created or reused author.
      setSelectedAuthorIds((currentIds) =>
        currentIds.includes(author.id)
          ? currentIds
          : [...currentIds, author.id],
      );

      setNewAuthorName("");
      setNewAuthorBiography("");
      setAuthorMessage(response.message ?? "Author added and selected.");
    } catch (error) {
      setCreateAuthorError(
        error instanceof Error ? error.message : "Failed to create author.",
      );
    } finally {
      setIsCreatingAuthor(false);
    }
  }

  // Load categories when the page opens.
  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  // Load authors when the page opens.
  useEffect(() => {
    void loadAuthors();
  }, [loadAuthors]);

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

    formData.set("authorIds", JSON.stringify(selectedAuthorIds));

    setIsSubmitting(true);

    try {
      const response = await uploadBook(formData);

      setSuccessMessage(
        response.message || "Book uploaded successfully as a draft.",
      );

      form.reset();
      setBookFile(null);
      setCoverFile(null);
      setSelectedAuthorIds([]);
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
    <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-slate-950 sm:px-6 sm:py-10 lg:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8">
          <h1 className="flex items-center gap-3 break-words text-2xl font-bold text-gray-900 dark:text-slate-100 sm:text-3xl">
            <BookPlus className="h-7 w-7 shrink-0 text-blue-600 dark:text-blue-400" />
            Upload a Book
          </h1>

          <p className="mt-2 text-gray-600 dark:text-slate-300">
            {" "}
            Add a new book to the BookHub catalog.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl bg-white p-5 shadow-sm dark:border dark:border-slate-700 dark:bg-slate-900 sm:p-8"
        >
          {/* Book title */}
          <div>
            <label
              htmlFor="title"
              className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-slate-300"
            >
              <BookText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Book Title *
            </label>

            <input
              id="title"
              name="title"
              type="text"
              maxLength={255}
              required
              placeholder="Enter the book title"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400 dark:focus:ring-blue-900"
            />
          </div>

          {/* Category selection */}
          <div>
            <label
              htmlFor="categoryId"
              className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-slate-300"
            >
              <Tags className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Category *
            </label>

            <select
              id="categoryId"
              name="categoryId"
              required
              disabled={isLoadingCategories || categories.length === 0}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:disabled:bg-slate-700 dark:focus:ring-blue-900"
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
                <p
                  role="alert"
                  className="text-sm text-red-600 dark:text-red-400"
                >
                  {" "}
                  Could not load categories: {categoryError}
                </p>

                <button
                  type="button"
                  onClick={() => void loadCategories()}
                  disabled={isLoadingCategories}
                  className="shrink-0 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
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
              className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-slate-300"
            >
              <AlignLeft className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Description
            </label>

            <textarea
              id="description"
              name="description"
              rows={5}
              placeholder="Enter a description of the book"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400 dark:focus:ring-blue-900"
            />
          </div>

          {/* ISBN */}
          <div>
            <label
              htmlFor="isbn"
              className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-slate-300"
            >
              <Barcode className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              ISBN
            </label>

            <input
              id="isbn"
              name="isbn"
              type="text"
              maxLength={20}
              placeholder="Enter the book ISBN (optional)"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400 dark:focus:ring-blue-900"
            />
          </div>

          {/* Authors */}
          <div>
            <label
              htmlFor="authors"
              className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-slate-300"
            >
              <UserPlus className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Authors (optional)
            </label>

            {isLoadingAuthors ? (
              <p className="text-sm text-gray-500 dark:text-slate-400">
                Loading authors...
              </p>
            ) : authorError ? (
              <div>
                <p className="text-sm text-red-600 dark:text-red-400">
                  {authorError}
                </p>
                <button
                  type="button"
                  onClick={() => void loadAuthors()}
                  className="mt-2 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  Try again
                </button>
              </div>
            ) : authors.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-slate-400">
                No authors available yet. You can add the first author below.
              </p>
            ) : (
              <>
                <select
                  id="authors"
                  multiple
                  value={selectedAuthorIds}
                  onChange={(event) =>
                    setSelectedAuthorIds(
                      Array.from(
                        event.currentTarget.selectedOptions,
                        (option) => option.value,
                      ),
                    )
                  }
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-blue-900"
                  size={Math.min(authors.length, 5)}
                >
                  {authors.map((author) => (
                    <option key={author.id} value={author.id}>
                      {author.name}
                    </option>
                  ))}
                </select>

                <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
                  Hold Ctrl (Windows) or Command (Mac) to select multiple
                  authors.
                </p>
              </>
            )}

            {/* Add a new author */}
            <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-slate-200">
                <UserPlus className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                Add an author
              </h3>

              <div>
                <label
                  htmlFor="newAuthorName"
                  className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300"
                >
                  Author name *
                </label>

                <input
                  id="newAuthorName"
                  type="text"
                  maxLength={150}
                  value={newAuthorName}
                  onChange={(event) => setNewAuthorName(event.target.value)}
                  placeholder="Enter the author's full name"
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400 dark:focus:ring-blue-900"
                />
              </div>

              <div className="mt-3">
                <label
                  htmlFor="newAuthorBiography"
                  className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300"
                >
                  Biography (optional)
                </label>

                <textarea
                  id="newAuthorBiography"
                  rows={3}
                  maxLength={5000}
                  value={newAuthorBiography}
                  onChange={(event) =>
                    setNewAuthorBiography(event.target.value)
                  }
                  placeholder="Enter a short biography of the author"
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400 dark:focus:ring-blue-900"
                />
              </div>

              {createAuthorError && (
                <p className="mt-3 text-sm text-red-600 dark:text-red-400">
                  {createAuthorError}
                </p>
              )}

              {authorMessage && (
                <p className="mt-3 text-sm text-green-600 dark:text-green-400">
                  {authorMessage}
                </p>
              )}

              <button
                type="button"
                onClick={() => void handleCreateAuthor()}
                disabled={isCreatingAuthor || !newAuthorName.trim()}
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <UserPlus className="h-4 w-4" />
                {isCreatingAuthor ? "Adding author..." : "Add author"}
              </button>
            </div>
          </div>
          {/* Book file */}
          <div>
            <label
              htmlFor="bookFile"
              className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-slate-300"
            >
              <FileUp className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Book File (PDF or EPUB) *
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <input
                id="bookFile"
                name="bookFile"
                type="file"
                accept=".pdf,.epub,application/pdf,application/epub+zip"
                required
                onChange={(event) =>
                  setBookFile(event.target.files?.[0] ?? null)
                }
                className="peer sr-only"
              />

              <label
                htmlFor="bookFile"
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 peer-focus-visible:outline-2 peer-focus-visible:outline-blue-500 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Paperclip className="h-4 w-4" />
                Choose file
              </label>

              <span className="max-w-full truncate text-sm text-gray-500 dark:text-slate-400">
                {bookFile ? bookFile.name : "No file chosen"}
              </span>
            </div>

            <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
              {" "}
              Maximum file size: 80 MB.
            </p>
          </div>

          {/* Optional cover image */}
          <div>
            <label
              htmlFor="coverImage"
              className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-slate-300"
            >
              <ImagePlus className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Cover Image (Optional)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                id="coverImage"
                name="coverImage"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={(event) =>
                  setCoverFile(event.target.files?.[0] ?? null)
                }
                className="peer sr-only"
              />

              <label
                htmlFor="coverImage"
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 peer-focus-visible:outline-2 peer-focus-visible:outline-blue-500 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Paperclip className="h-4 w-4" />
                Choose image
              </label>

              <span className="max-w-full truncate text-sm text-gray-500 dark:text-slate-400">
                {coverFile ? coverFile.name : "No image chosen"}
              </span>
            </div>

            <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
              {" "}
              JPEG, PNG, or WebP. Maximum size: 8 MB.
            </p>
          </div>

          {/* Feedback messages */}
          {errorMessage && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {" "}
              {errorMessage}
            </p>
          )}

          {successMessage && (
            <p
              role="status"
              className="text-sm text-green-600 dark:text-green-400"
            >
              {" "}
              {successMessage}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={
              isSubmitting || isLoadingCategories || categories.length === 0
            }
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Upload className="h-5 w-5" />
            {isSubmitting ? "Uploading Book..." : "Upload Book"}
          </button>
        </form>
      </div>
    </main>
  );
}

export default AdminUploadBookPage;

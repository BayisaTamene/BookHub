import { useEffect, useRef, useState, type FormEvent } from "react";

import { updateBook, replaceBookCover, replaceBookFile } from "../lib/books";
import { getAuthors, createAuthor } from "../lib/authors";

import type { AdminBook } from "../types/books";
import type { Author } from "../types/authors";
import type { Category } from "../types/categories";

interface Props {
  book: AdminBook | null;
  categories: Category[];
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

function EditBookModal({ book, categories, isOpen, onClose, onSaved }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isbn, setIsbn] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [publicationDate, setPublicationDate] = useState("");

  const [authors, setAuthors] = useState<Author[]>([]);
  const [authorIds, setAuthorIds] = useState<string[]>([]);
  const [newAuthorName, setNewAuthorName] = useState("");

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [bookFile, setBookFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);
  const [authorLoading, setAuthorLoading] = useState(false);

  const [error, setError] = useState("");
  const [authorError, setAuthorError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  // Keep the native dialog lifecycle consistent with ConfirmDialog.
  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Populate the form and load available authors.
  useEffect(() => {
    if (!isOpen || !book) return;

    setTitle(book.title);
    setDescription(book.description ?? "");
    setIsbn(book.isbn ?? "");
    setCategoryId(book.category.id);
    setPublicationDate(book.originalPublishedAt?.slice(0, 10) ?? "");

    setAuthorIds(book.authors.map((item) => item.author.id));

    setAuthors([]);
    setNewAuthorName("");
    setCoverFile(null);
    setBookFile(null);
    setError("");
    setInfoMessage("");
    setAuthorError("");

    let active = true;

    async function loadAuthors() {
      try {
        setAuthorLoading(true);

        const response = await getAuthors();

        if (active) {
          setAuthors(response.data);
        }
      } catch (err) {
        if (active) {
          setAuthorError(
            err instanceof Error ? err.message : "Failed to load authors.",
          );
        }
      } finally {
        if (active) {
          setAuthorLoading(false);
        }
      }
    }

    void loadAuthors();

    return () => {
      active = false;
    };
  }, [isOpen, book]);

  // Prevent accidental closure while an operation is running.
  function handleCancel(event: React.SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();

    if (!loading && !authorLoading) {
      onClose();
    }
  }

  // Close the modal when the user clicks its backdrop.
  function handleDialogClick(event: React.MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget && !loading && !authorLoading) {
      onClose();
    }
  }

  // Create an author and automatically select the new author.
  async function handleCreateAuthor() {
    if (!newAuthorName.trim()) return;

    try {
      setAuthorLoading(true);
      setAuthorError("");

      const response = await createAuthor({
        name: newAuthorName.trim(),
      });

      const author = response.data;

      setAuthors((current) =>
        [...current.filter((item) => item.id !== author.id), author].sort(
          (a, b) => a.name.localeCompare(b.name),
        ),
      );

      setAuthorIds((current) =>
        current.includes(author.id) ? current : [...current, author.id],
      );

      setNewAuthorName("");
    } catch (err) {
      setAuthorError(
        err instanceof Error ? err.message : "Failed to create author.",
      );
    } finally {
      setAuthorLoading(false);
    }
  }

  // Save only metadata or files that have actually changed.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!book) return;

    setError("");
    setInfoMessage("");

    // Normalize optional values before comparing them.
    const normalizedDescription = description.trim() || null;
    const normalizedIsbn = isbn.trim() || null;
    const normalizedPublicationDate = publicationDate || null;

    // Compare author IDs without depending on their selection order.
    const originalAuthorIds = book.authors.map((item) => item.author.id).sort();

    const currentAuthorIds = [...authorIds].sort();

    const metadataChanged =
      title.trim() !== book.title ||
      normalizedDescription !== (book.description?.trim() || null) ||
      normalizedIsbn !== (book.isbn?.trim() || null) ||
      categoryId !== book.category.id ||
      normalizedPublicationDate !==
        (book.originalPublishedAt?.slice(0, 10) || null) ||
      JSON.stringify(currentAuthorIds) !== JSON.stringify(originalAuthorIds);

    const filesChanged = Boolean(coverFile || bookFile);

    if (!metadataChanged && !filesChanged) {
      setInfoMessage("No changes detected. Nothing was updated.");
      return;
    }

    try {
      setLoading(true);

      if (metadataChanged) {
        await updateBook(book.id, {
          title: title.trim(),
          description: normalizedDescription,
          isbn: normalizedIsbn,
          categoryId,
          originalPublishedAt: normalizedPublicationDate,
          authorIds,
        });
      }

      if (coverFile) {
        await replaceBookCover(book.id, coverFile);
      }

      if (bookFile) {
        await replaceBookFile(book.id, bookFile);
      }

      onSaved();
    } catch (err) {
      setError(
        `${err instanceof Error ? err.message : "Failed to update book."} Some earlier changes may already have been saved. Reopen the book to check its current information.`,
      );
    } finally {
      setLoading(false);
    }
  }

  if (!book) return null;

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100";

  const labelClass =
    "mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300";

  const sectionClass =
    "space-y-4 border-t border-gray-200 pt-5 dark:border-slate-700";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="edit-book-heading"
      onCancel={handleCancel}
      onClick={handleDialogClick}
      className="m-auto max-h-[90dvh] w-[calc(100%-1rem)] max-w-3xl overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-0 shadow-xl backdrop:bg-slate-900/60 dark:border-slate-700 dark:bg-slate-900 dark:backdrop:bg-black/70 sm:w-[calc(100%-2rem)]"
    >
      <form onSubmit={handleSubmit}>
        {/* Sticky header remains visible while the dialog scrolls. */}
        <div className="sticky top-0 z-10 border-b border-gray-200 bg-white px-5 py-4 dark:border-slate-700 dark:bg-slate-900 sm:px-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2
                id="edit-book-heading"
                className="text-xl font-semibold text-gray-900 dark:text-white"
              >
                Edit Book
              </h2>

              <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                Update book information and files.
              </p>
            </div>

            <button
              type="button"
              aria-label="Close edit book modal"
              onClick={onClose}
              disabled={loading || authorLoading}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xl text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              &times;
            </button>
          </div>
        </div>

        {/* Form fields use natural height; the dialog handles scrolling. */}
        <div className="space-y-5 px-5 py-6 sm:px-7">
          {infoMessage && (
            <p
              role="status"
              className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {infoMessage}
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"
            >
              {error}
            </p>
          )}

          <div>
            <label htmlFor="edit-title" className={labelClass}>
              Title *
            </label>

            <input
              id="edit-title"
              required
              maxLength={255}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="edit-description" className={labelClass}>
              Description
            </label>

            <textarea
              id="edit-description"
              rows={4}
              maxLength={5000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-isbn" className={labelClass}>
                ISBN
              </label>

              <input
                id="edit-isbn"
                maxLength={20}
                value={isbn}
                onChange={(event) => setIsbn(event.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="edit-category" className={labelClass}>
                Category *
              </label>

              <select
                id="edit-category"
                required
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className={inputClass}
              >
                <option value="" disabled>
                  Select category
                </option>

                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="edit-date" className={labelClass}>
              Original Publication Date
            </label>

            <input
              id="edit-date"
              type="date"
              value={publicationDate}
              onChange={(event) => setPublicationDate(event.target.value)}
              className={inputClass}
            />
          </div>

          {/* Author selection and creation. */}
          <div className={sectionClass}>
            <div>
              <label htmlFor="edit-authors" className={labelClass}>
                Authors
              </label>

              <select
                id="edit-authors"
                multiple
                size={5}
                value={authorIds}
                disabled={authorLoading}
                onChange={(event) =>
                  setAuthorIds(
                    Array.from(
                      event.target.selectedOptions,
                      (option) => option.value,
                    ),
                  )
                }
                className={inputClass}
              >
                {authors.map((author) => (
                  <option key={author.id} value={author.id}>
                    {author.name}
                  </option>
                ))}
              </select>

              <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                Hold Ctrl or Command to select multiple authors.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={newAuthorName}
                onChange={(event) => setNewAuthorName(event.target.value)}
                placeholder="New author name"
                aria-label="New author name"
                className={inputClass}
              />

              <button
                type="button"
                disabled={authorLoading || !newAuthorName.trim()}
                onClick={handleCreateAuthor}
                className="shrink-0 rounded-lg bg-slate-700 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-600 dark:hover:bg-slate-500"
              >
                {authorLoading ? "Processing..." : "Add Author"}
              </button>
            </div>

            {authorError && (
              <p
                role="alert"
                className="text-sm text-red-600 dark:text-red-400"
              >
                {authorError}
              </p>
            )}
          </div>

          {/* Cover image replacement. */}
          <div className={sectionClass}>
            <div className="w-full">
              <h3 className={labelClass}>Replace cover image</h3>

              <p className="mb-3 text-sm text-gray-500 dark:text-slate-400">
                Select a new image to replace the book's current cover.
              </p>

              <input
                id="edit-cover"
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                onChange={(event) =>
                  setCoverFile(event.target.files?.[0] ?? null)
                }
                className="peer sr-only"
              />

              <label
                htmlFor="edit-cover"
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-blue-600 bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-focus-visible:ring-offset-2 dark:peer-focus-visible:ring-offset-slate-900"
              >
                Choose replacement cover
              </label>

              <p
                aria-live="polite"
                className="mt-3 break-all text-sm font-medium text-gray-700 dark:text-slate-200"
              >
                {coverFile
                  ? `Selected: ${coverFile.name}`
                  : "No replacement selected — current cover will be kept."}
              </p>

              <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                Accepted formats: JPEG, PNG or WEBP. Maximum size: 8 MB.
              </p>
            </div>
          </div>

          {/* PDF/EPUB replacement. */}
          <div className={sectionClass}>
            <div className="w-full">
              <h3 className={labelClass}>Replace book file</h3>

              <p className="mb-3 text-sm text-gray-500 dark:text-slate-400">
                Select a new PDF or EPUB to replace the currently stored book
                file.
              </p>

              <input
                id="edit-book-file"
                type="file"
                accept=".pdf,.epub"
                onChange={(event) =>
                  setBookFile(event.target.files?.[0] ?? null)
                }
                className="peer sr-only"
              />

              <label
                htmlFor="edit-book-file"
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-blue-600 bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-focus-visible:ring-offset-2 dark:peer-focus-visible:ring-offset-slate-900"
              >
                Choose replacement book file
              </label>

              <p
                aria-live="polite"
                className="mt-3 break-all text-sm font-medium text-gray-700 dark:text-slate-200"
              >
                {bookFile
                  ? `Selected: ${bookFile.name}`
                  : "No replacement selected — current book file will be kept."}
              </p>

              <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                Accepted formats: PDF or EPUB. Maximum size: 80 MB.
              </p>
            </div>
          </div>
        </div>

        {/* Sticky footer remains accessible while scrolling. */}
        <div className="sticky bottom-0 z-10 flex flex-col-reverse gap-3 border-t border-gray-200 bg-gray-50 px-5 py-4 dark:border-slate-700 dark:bg-slate-950 sm:flex-row sm:justify-end sm:px-7">
          <button
            type="button"
            onClick={onClose}
            disabled={loading || authorLoading}
            className="rounded-lg border border-gray-300 px-5 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={loading || authorLoading}
            className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default EditBookModal;

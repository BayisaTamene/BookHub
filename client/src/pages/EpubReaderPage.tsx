import { useEffect, useRef, useState } from "react";
import { useTheme } from "../context/ThemeContext";
import { Link, useParams } from "react-router";
import ePub from "@likecoin/epub-ts";

import {
  getReadingProgress,
  saveReadingProgress,
} from "../services/readingProgress.service";

function EpubReaderPage() {
  const { id } = useParams();
  const { theme } = useTheme();

  // The EPUB library renders the book inside this element.
  const readerRef = useRef<HTMLDivElement | null>(null);

  // Keep the active rendition available to the reader controls.
  const renditionRef = useRef<ReturnType<
    ReturnType<typeof ePub>["renderTo"]
  > | null>(null);

  // Tracks the theme currently applied to the EPUB document.
  const appliedThemeRef = useRef<"light" | "dark" | null>(null);

  const [loading, setLoading] = useState(true);
  const [readerReady, setReaderReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [navigationError, setNavigationError] = useState<string | null>(null);

  // Indicates whether the saved reading position has been checked.
  const [progressReady, setProgressReady] = useState(false);

  // Stores the current EPUB reading position.
  const currentCfiRef = useRef<string | null>(null);

  // Prevents the initial restored position from triggering a save.
  const isRestoringProgressRef = useRef(false);

  // Tracks whether a reading-progress save has failed.
  const [progressSaveError, setProgressSaveError] = useState(false);

  // Holds the latest reading location and triggers the save effect.
  const [currentCfi, setCurrentCfi] = useState<string | null>(null);

  // Tracks whether the user has moved from the initially restored location.
  const hasUserNavigatedRef = useRef(false);

  const [fontSize, setFontSize] = useState(100);

  const [toc, setToc] = useState<ReturnType<typeof ePub>["navigation"]["toc"]>(
    [],
  );

  useEffect(() => {
    const controller = new AbortController();

    let cancelled = false;
    let book: ReturnType<typeof ePub> | null = null;
    let rendition: ReturnType<ReturnType<typeof ePub>["renderTo"]> | null =
      null;

    async function loadEpub() {
      if (!id) {
        setError("A book ID was not provided.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setReaderReady(false);
        setError(null);
        setNavigationError(null);
        setProgressReady(false);
        currentCfiRef.current = null;
        isRestoringProgressRef.current = true;
        setProgressSaveError(false);
        setCurrentCfi(null);
        hasUserNavigatedRef.current = false;
        setToc([]);
        setFontSize(100);

        // Request the EPUB file from the existing backend endpoint.
        const response = await fetch(
          `/api/books/${encodeURIComponent(id)}/read`,
          {
            credentials: "include",
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "This book is not available for reading."
              : "Unable to load this book.",
          );
        }

        // Read the EPUB response as binary data.
        const epubData = await response.arrayBuffer();

        if (cancelled) return;

        // Let the EPUB library process the book.
        book = ePub(epubData);

        await book.ready;

        if (cancelled) return;

        // Make the table of contents available to the interface.
        setToc(book.navigation.toc);

        const readerElement = readerRef.current;

        if (!readerElement) {
          throw new Error("The EPUB reader could not be initialized.");
        }

        // Render the book in a paginated reading layout.
        rendition = book.renderTo(readerElement, {
          width: "100%",
          height: "70vh",
          flow: "paginated",
          spread: "none",
          allowScriptedContent: false,
          allowPopups: false,
        });

        renditionRef.current = rendition;

        // Register themes for the content rendered inside the EPUB iframe.
        rendition.themes.register({
          light: {
            body: {
              color: "#0f172a !important",
              background: "#ffffff !important",
            },
            a: {
              color: "#2563eb !important",
            },
          },
          dark: {
            body: {
              color: "#f1f5f9 !important",
              background: "#0f172a !important",
            },
            a: {
              color: "#93c5fd !important",
            },
          },
        });

        // Track the current reading location whenever EPUB navigation occurs.
        rendition.on("relocated", (location) => {
          const nextCfi = location.start.cfi;

          if (!nextCfi) return;

          currentCfiRef.current = nextCfi;
          setCurrentCfi(nextCfi);

          // The first location event completes the initial restoration.
          if (isRestoringProgressRef.current) {
            isRestoringProgressRef.current = false;
            setProgressReady(true);
            return;
          }

          // Later location changes indicate user navigation.
          hasUserNavigatedRef.current = true;
        });

        rendition.themes.fontSize(`${fontSize}%`);

        // Retrieve the previously saved EPUB reading position.
        let savedCfi: string | undefined;

        try {
          const result = await getReadingProgress(id);

          if (cancelled) return;

          savedCfi = result.data.progress?.currentCfi ?? undefined;
        } catch {
          // If progress retrieval fails, open the EPUB from the beginning.
        }

        if (cancelled) return;

        // Restore the saved position, falling back to the beginning
        // if the saved CFI is no longer valid.
        try {
          await rendition.display(savedCfi);
        } catch {
          if (cancelled) return;

          if (!savedCfi) {
            throw new Error("Unable to display this EPUB book.");
          }

          // Discard the invalid saved position and try the beginning.
          currentCfiRef.current = null;
          setCurrentCfi(null);
          hasUserNavigatedRef.current = false;
          isRestoringProgressRef.current = true;

          await rendition.display();
        }

        if (!cancelled) {
          setReaderReady(true);
        }
      } catch (err) {
        if (cancelled || controller.signal.aborted) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while loading the EPUB.",
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadEpub();

    // Release the network request and EPUB resources on cleanup.
    return () => {
      cancelled = true;
      controller.abort();

      renditionRef.current = null;
      appliedThemeRef.current = null;

      if (rendition) {
        rendition.destroy();
      }

      if (book) {
        void book.destroy();
      }
    };
  }, [id]);

  // Apply the selected BookHub theme without reloading the EPUB.
  useEffect(() => {
    const rendition = renditionRef.current;

    if (!rendition || !readerReady || appliedThemeRef.current === theme) {
      return;
    }

    rendition.themes.select(theme);
    appliedThemeRef.current = theme;
  }, [theme, readerReady]);

  // Save the reading position after the user navigates through the EPUB.
  useEffect(() => {
    if (
      !id ||
      !readerReady ||
      !progressReady ||
      !currentCfi ||
      !hasUserNavigatedRef.current
    ) {
      return;
    }

    // Wait briefly so rapid navigation produces only one save.
    const timeoutId = window.setTimeout(async () => {
      try {
        await saveReadingProgress(id, { currentCfi });
        setProgressSaveError(false);
      } catch {
        setProgressSaveError(true);
      }
    }, 700);

    // Cancel the pending save if the location changes again or the reader closes.
    return () => window.clearTimeout(timeoutId);
  }, [id, currentCfi, readerReady, progressReady]);

  function changeFontSize(amount: number) {
    setFontSize((currentSize) => {
      const nextSize = Math.min(160, Math.max(80, currentSize + amount));

      renditionRef.current?.themes.fontSize(`${nextSize}%`);

      return nextSize;
    });
  }

  async function goToChapter(href: string) {
    const rendition = renditionRef.current;

    if (!rendition) return;

    try {
      await rendition.display(href);
      setNavigationError(null);
    } catch {
      setNavigationError(
        "Unable to open the selected chapter. Please try again.",
      );
    }
  }

  async function changePage(direction: "previous" | "next") {
    const rendition = renditionRef.current;

    if (!rendition) return;

    try {
      if (direction === "previous") {
        await rendition.prev();
      } else {
        await rendition.next();
      }

      setNavigationError(null);
    } catch {
      setNavigationError(
        "Unable to change the reading location. Please try again.",
      );
    }
  }

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-6 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl">
        {id ? (
          <Link
            to={`/books/${id}`}
            className="mb-6 inline-block text-sm font-medium text-blue-600 hover:text-blue-800"
          >
            &larr; Back to Book Details
          </Link>
        ) : (
          <Link
            to="/explore"
            className="mb-6 inline-block text-sm font-medium text-blue-600 hover:text-blue-800"
          >
            &larr; Back to Explore
          </Link>
        )}

        <h1 className="mb-4 text-2xl font-bold text-gray-900 dark:text-slate-100">
          EPUB Reader
        </h1>
        {loading && (
          <p
            role="status"
            className="py-8 text-center text-gray-600 dark:text-slate-400"
          >
            {" "}
            Loading book...
          </p>
        )}

        {!loading && error && (
          <p
            role="alert"
            className="rounded-lg bg-red-100 p-4 text-red-700 dark:bg-red-950 dark:text-red-300"
          >
            {" "}
            {error}
          </p>
        )}

        <div
          className={
            error
              ? "hidden"
              : "grid grid-cols-1 gap-4 lg:grid-cols-[240px_minmax(0,1fr)]"
          }
        >
          {/* Table of contents */}
          <aside className="min-w-0 rounded-lg bg-white p-3 shadow-sm sm:p-4 dark:bg-slate-900 dark:border dark:border-slate-700">
            <h2 className="mb-3 font-semibold text-gray-900 dark:text-slate-100">
              Contents
            </h2>
            {toc.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-slate-400">
                No table of contents available.
              </p>
            ) : (
              <nav className="max-h-[60vh] space-y-2 overflow-y-auto">
                {toc.map((item) => (
                  <button
                    key={`${item.id}-${item.href}`}
                    type="button"
                    onClick={() => void goToChapter(item.href)}
                    disabled={!readerReady}
                    className="block w-full rounded px-2 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {item.label}
                  </button>
                ))}
              </nav>
            )}
          </aside>

          {/* Reading area and controls */}
          <section className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center justify-center gap-3 rounded-lg bg-white p-3 shadow-sm:p-4 dark:bg-slate-900 dark:border dark:border-slate-700">
              <button
                type="button"
                onClick={() => void changePage("previous")}
                disabled={!readerReady}
                className="rounded bg-gray-200 px-4 py-2 disabled:opacity-50 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
              >
                Previous
              </button>

              <button
                type="button"
                onClick={() => void changePage("next")}
                disabled={!readerReady}
                className="rounded bg-gray-200 px-4 py-2 disabled:opacity-50 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
              >
                Next
              </button>

              <button
                type="button"
                onClick={() => changeFontSize(-10)}
                disabled={!readerReady || fontSize <= 80}
                className="rounded bg-gray-200 px-4 py-2 disabled:opacity-50 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
              >
                A-
              </button>

              <span className="text-sm text-gray-700 dark:text-slate-300">
                {fontSize}%
              </span>
              <button
                type="button"
                onClick={() => changeFontSize(10)}
                disabled={!readerReady || fontSize >= 160}
                className="rounded bg-gray-200 px-4 py-2 disabled:opacity-50 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
              >
                A+
              </button>
            </div>

            {navigationError && (
              <p
                className="mb-3 rounded-lg bg-yellow-100 p-3 text-sm text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300"
                role="alert"
              >
                {navigationError}
              </p>
            )}

            {progressSaveError && (
              <p
                className="mb-3 text-sm text-red-600 dark:text-red-400"
                role="status"
              >
                Unable to save your reading progress. Your latest position may
                not be saved.
              </p>
            )}

            {/* The EPUB library renders its content inside this element. */}
            <div className="overflow-hidden rounded-lg bg-white p-2 shadow-sm dark:bg-slate-900 dark:border dark:border-slate-700">
              {" "}
              <div ref={readerRef} />
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

export default EpubReaderPage;

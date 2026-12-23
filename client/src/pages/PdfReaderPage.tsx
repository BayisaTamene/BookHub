import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import {
  getDocument,
  type PDFDocumentProxy,
  type PDFPageProxy,
} from "pdfjs-dist";
import {
  getReadingProgress,
  saveReadingProgress,
} from "../services/readingProgress.service";

// Configure the PDF.js worker before loading PDF documents.
import "../lib/pdf";

function PdfReaderPage() {
  // Read the book ID from the current URL.
  const { id } = useParams();

  // Holds the canvas element used to display the current PDF page.
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Keeps track of the active PDF.js rendering operation.
  // This prevents two rendering operations from using the same canvas.
  const renderTaskRef = useRef<ReturnType<PDFPageProxy["render"]> | null>(null);

  // Store the loaded PDF document.
  const [pdfDocument, setPdfDocument] = useState<PDFDocumentProxy | null>(null);

  // Track the current page.
  const [currentPage, setCurrentPage] = useState(1);

  // Indicates whether the saved reading position has been checked.
  const [progressReady, setProgressReady] = useState(false);

  // Tracks whether the user has manually changed the current page.
  const userChangedPageRef = useRef(false);

  // Stores an error if reading progress cannot be saved.
  const [progressSaveError, setProgressSaveError] = useState(false);

  // Derive the total page count from the loaded PDF.
  const totalPages = pdfDocument?.numPages ?? 0;

  // A scale of 1 represents 100% zoom.
  const [scale, setScale] = useState(1.2);

  // Track loading and error states.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load the PDF whenever the book ID changes.
  useEffect(() => {
    const controller = new AbortController();

    // Keep the PDF.js loading task available for cleanup.
    let loadingTask: ReturnType<typeof getDocument> | null = null;

    async function loadPdf() {
      if (!id) {
        setError("A book ID was not provided.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        setProgressReady(false);
        userChangedPageRef.current = false;
        setProgressSaveError(false);
        setPdfDocument(null);
        setCurrentPage(1);
        setScale(1.2);

        // Request the PDF from our backend.
        const response = await fetch(
          `/api/books/${encodeURIComponent(id)}/read`,
          {
            credentials: "include",
            signal: controller.signal,
          },
        );

        // Handle unavailable books and other HTTP errors.
        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "This book is not available for reading."
              : "Unable to load this book.",
          );
        }

        const pdfData = await response.arrayBuffer();
        loadingTask = getDocument({ data: pdfData });
        const loadedDocument = await loadingTask.promise;

        if (controller.signal.aborted) return;

        // Restore the user's previously saved page, if one exists.
        let restoredPage = 1;

        try {
          const result = await getReadingProgress(id);

          if (controller.signal.aborted) return;

          const savedPage = result.data.progress?.currentPage;

          // Only restore a page that exists in this PDF.
          if (
            savedPage !== null &&
            savedPage !== undefined &&
            Number.isInteger(savedPage) &&
            savedPage >= 1 &&
            savedPage <= loadedDocument.numPages
          ) {
            restoredPage = savedPage;
          }
        } catch {
          // If progress retrieval fails, open the PDF from page 1.
        }

        if (controller.signal.aborted) return;

        setCurrentPage(restoredPage);
        setProgressReady(true);
        setPdfDocument(loadedDocument);
      } catch (err) {
        // Aborted requests are expected during cleanup.
        if (controller.signal.aborted) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while loading the PDF.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadPdf();

    // Abort the request and release PDF.js resources during cleanup.
    return () => {
      controller.abort();

      if (loadingTask) {
        void loadingTask.destroy().catch(() => {
          // Ignore cleanup errors when the loading task is already stopped.
        });
      }
    };
  }, [id]);

  // Render the selected page whenever the page or zoom changes.
  useEffect(() => {
    // Capture the current PDF and canvas references.
    const loadedPdf = pdfDocument;
    const canvas = canvasRef.current;

    // Do not render until the PDF and canvas are available.
    if (!loadedPdf || loading || error || !canvas) {
      return;
    }

    let cancelled = false;

    let renderTask: ReturnType<PDFPageProxy["render"]> | null = null;

    // The parameters guarantee that the PDF and canvas are not null.
    async function renderPage(
      pdf: PDFDocumentProxy,
      targetCanvas: HTMLCanvasElement,
    ) {
      try {
        // Cancel and wait for any previous rendering operation.
        const previousTask = renderTaskRef.current;

        if (previousTask) {
          previousTask.cancel();

          try {
            await previousTask.promise;
          } catch {
            // Cancellation of the previous render is expected.
          }
        }

        // Stop if this effect has already been cleaned up.
        if (cancelled) {
          return;
        }

        // Retrieve the selected page from the loaded PDF.
        const page = await pdf.getPage(currentPage);

        if (cancelled) {
          return;
        }

        // Calculate the page dimensions for the selected zoom level.
        const viewport = page.getViewport({ scale });

        // Set the canvas dimensions before drawing.
        targetCanvas.width = Math.floor(viewport.width);
        targetCanvas.height = Math.floor(viewport.height);

        // Start rendering the page onto the canvas.
        renderTask = page.render({
          canvas: targetCanvas,
          viewport,
        });

        // Keep a reference to the active rendering operation.
        renderTaskRef.current = renderTask;

        await renderTask.promise;
      } catch (err) {
        // Ignore errors caused by intentional rendering cancellation.
        if (
          cancelled ||
          (err instanceof Error && err.name === "RenderingCancelledException")
        ) {
          return;
        }

        setError("Unable to display this PDF page.");
      } finally {
        // Clear the reference only if it belongs to this render.
        if (renderTaskRef.current === renderTask) {
          renderTaskRef.current = null;
        }
      }
    }

    // Both arguments have already passed the null checks above.
    void renderPage(loadedPdf, canvas);

    // Cancel the active rendering operation when this effect is replaced.
    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfDocument, currentPage, scale, loading, error]);

  // Save the reading position after the user changes pages.
  useEffect(() => {
    if (
      !id ||
      !pdfDocument ||
      loading ||
      error ||
      !progressReady ||
      !userChangedPageRef.current
    ) {
      return;
    }

    // Wait briefly so rapid page changes produce only one save.
    const timeoutId = window.setTimeout(async () => {
      try {
        await saveReadingProgress(id, { currentPage });
        setProgressSaveError(false);
      } catch {
        setProgressSaveError(true);
      }
    }, 700);

    // Cancel the pending save if the page changes again or the reader closes.
    return () => window.clearTimeout(timeoutId);
  }, [id, currentPage, pdfDocument, loading, error, progressReady]);

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-6 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl">
        {/* Return to the book's details page. */}
        <Link
          to={`/books/${id}`}
          className="mb-6 inline-block text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          &larr; Back to Book Details
        </Link>

        <h1 className="mb-4 text-2xl font-bold text-gray-900 dark:text-slate-100">
          PDF Reader
        </h1>
        {/* Show a loading message while the PDF is being downloaded. */}
        {loading && (
          <p className="py-8 text-center text-gray-600 dark:text-slate-400">
            Loading book...
          </p>
        )}

        {/* Show an error instead of a broken reader. */}
        {!loading && error && (
          <p className="rounded-lg bg-red-100 p-4 text-red-700 dark:bg-red-950 dark:text-red-300">
            {error}
          </p>
        )}

        {/* Display reader controls after the PDF has loaded. */}
        {!loading && !error && pdfDocument && (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-center gap-3 rounded-lg bg-white p-3 shadow-sm sm:p-4 dark:bg-slate-900 dark:border dark:border-slate-700">
              {" "}
              {/* Move to the previous page. */}
              <button
                type="button"
                onClick={() => {
                  if (currentPage > 1) {
                    userChangedPageRef.current = true;
                    setCurrentPage((page) => Math.max(1, page - 1));
                  }
                }}
                disabled={currentPage <= 1}
                className="rounded bg-gray-200 px-4 py-2 text-gray-900 hover:bg-gray-300 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm font-medium text-gray-700 dark:text-slate-300">
                Page {currentPage} of {totalPages}
              </span>
              {/* Move to the next page. */}
              <button
                type="button"
                onClick={() => {
                  if (currentPage < totalPages) {
                    userChangedPageRef.current = true;
                    setCurrentPage((page) => Math.min(totalPages, page + 1));
                  }
                }}
                disabled={currentPage >= totalPages}
                className="rounded bg-gray-200 px-4 py-2 text-gray-900 hover:bg-gray-300 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
              {/* Reduce the current zoom level. */}
              <button
                type="button"
                onClick={() => setScale((value) => Math.max(0.6, value - 0.2))}
                disabled={scale <= 0.6}
                className="rounded bg-gray-200 px-4 py-2 text-gray-900 hover:bg-gray-300 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600 disabled:opacity-50"
              >
                Zoom Out
              </button>
              <span className="text-sm text-gray-700 dark:text-slate-300">
                {" "}
                {Math.round(scale * 100)}%
              </span>
              {/* Increase the current zoom level. */}
              <button
                type="button"
                onClick={() => setScale((value) => Math.min(2.5, value + 0.2))}
                disabled={scale >= 2.5}
                className="rounded bg-gray-200 px-4 py-2 text-gray-900 hover:bg-gray-300 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600 disabled:opacity-50"
              >
                Zoom In
              </button>
            </div>

            {/* Reading-progress save warning */}
            {progressSaveError && (
              <p
                className="text-sm text-red-600 dark:text-red-400"
                role="status"
              >
                {" "}
                Unable to save your reading progress. Your latest position may
                not be saved.
              </p>
            )}

            {/* PDF.js draws the currently selected page here. */}
            <div className="overflow-auto rounded-lg bg-gray-300 p-2 sm:p-4 dark:bg-slate-800">
              {" "}
              <div className="flex w-max min-w-full justify-center">
                <canvas
                  ref={canvasRef}
                  className="h-auto bg-white shadow-md dark:invert dark:hue-rotate-180"
                />
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

export default PdfReaderPage;

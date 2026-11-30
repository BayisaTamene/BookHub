import { GlobalWorkerOptions } from "pdfjs-dist";

import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

// Configure the PDF.js worker used for background PDF processing.
GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import express from "express";
import multer from "multer";
import { test } from "node:test";
import type { NextFunction, Request, Response } from "express";

import AppError from "../utils/app-error.js";
import errorHandler from "./error.middleware.js";

test("error handler returns the intended AppError status and message", async () => {
  const app = express();

  app.get("/app-error", (_req, _res, next) => {
    next(new AppError("Book not found.", 404));
  });

  app.use(errorHandler);

  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");

  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");

    const response = await fetch(`http://127.0.0.1:${address.port}/app-error`);

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), {
      success: false,
      message: "Book not found.",
    });
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  }
});

test("error handler hides unexpected internal error details", async () => {
  const app = express();

  app.get("/unexpected-error", (_req, _res, next) => {
    next(new Error("Sensitive database connection details."));
  });

  app.use(errorHandler);

  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");

  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");

    const response = await fetch(
      `http://127.0.0.1:${address.port}/unexpected-error`,
    );

    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), {
      success: false,
      message: "Internal server error.",
    });
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  }
});

test("error handler returns 413 for Multer file-size errors", async () => {
  const app = express();

  app.get("/multer-error", (_req, _res, next) => {
    const error = new multer.MulterError("LIMIT_FILE_SIZE");
    next(error);
  });

  app.use(errorHandler);

  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");

  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");

    const response = await fetch(
      `http://127.0.0.1:${address.port}/multer-error`,
    );

    assert.equal(response.status, 413);
    assert.deepEqual(await response.json(), {
      success: false,
      message: "Uploaded file exceeds the allowed size.",
    });
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  }
});

test("error handler returns 400 for other Multer errors", async () => {
  const app = express();

  app.get("/multer-error", (_req, _res, next) => {
    const error = new multer.MulterError("LIMIT_UNEXPECTED_FILE");
    next(error);
  });

  app.use(errorHandler);

  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");

  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");

    const response = await fetch(
      `http://127.0.0.1:${address.port}/multer-error`,
    );

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
      success: false,
      message: "Unexpected file field or too many files.",
    });
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  }
});

test("error handler delegates errors when response headers have already been sent", () => {
  const error = new Error("Stream failed after headers were sent.");
  let forwardedError: unknown;

  const next: NextFunction = (receivedError) => {
    forwardedError = receivedError;
  };

  errorHandler(error, {} as Request, { headersSent: true } as Response, next);

  assert.equal(forwardedError, error);
});

import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import express from "express";
import { test } from "node:test";

import errorHandler from "./error.middleware.js";
import notFoundHandler from "./not-found.middleware.js";

test("not-found middleware returns a generic 404 response", async () => {
  const app = express();

  app.use(notFoundHandler);
  app.use(errorHandler);

  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");

  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");

    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/unknown`,
    );

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), {
      success: false,
      message: "Route not found.",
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

test("not-found middleware does not expose sensitive query parameters", async () => {
  const app = express();

  app.use(notFoundHandler);
  app.use(errorHandler);

  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");

  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");

    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/unknown?token=secret-value&email=reader@example.com`,
    );

    const responseText = await response.text();

    assert.equal(response.status, 404);
    assert.equal(responseText.includes("secret-value"), false);
    assert.equal(responseText.includes("reader@example.com"), false);
    assert.equal(responseText.includes("token"), false);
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

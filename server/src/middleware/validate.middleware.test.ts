import assert from "node:assert/strict";
import type { NextFunction, Request, Response } from "express";
import { test } from "node:test";
import { z } from "zod";

import { validate } from "./validate.middleware.js";

test("validate replaces the request body with parsed data", () => {
  const middleware = validate(
    z.object({
      email: z.string().trim().toLowerCase().email(),
    }),
  );

  const req = {
    body: { email: "  READER@EXAMPLE.COM  " },
  } as Request;

  const res = {
    locals: {},
  } as Response;

  let nextCalled = false;

  const next: NextFunction = () => {
    nextCalled = true;
  };

  middleware(req, res, next);

  assert.equal(nextCalled, true);
  assert.deepEqual(req.body, {
    email: "reader@example.com",
  });
});

test("validate stores parsed query parameters in response locals", () => {
  const middleware = validate(
    z.object({
      page: z.coerce.number().int().min(1).default(1),
    }),
    "query",
  );

  const req = {
    query: { page: "3" },
  } as unknown as Request;

  const res = {
    locals: {},
  } as Response;

  let nextCalled = false;

  const next: NextFunction = () => {
    nextCalled = true;
  };

  middleware(req, res, next);

  assert.equal(nextCalled, true);
  assert.deepEqual(res.locals.validated, {
    query: { page: 3 },
  });

  // Query parameters remain unchanged; controllers should use validated data.
  assert.deepEqual(req.query, { page: "3" });
});

test("validate stores parsed route parameters in response locals", () => {
  const middleware = validate(
    z.object({
      id: z.string().uuid(),
    }),
    "params",
  );

  const validId = "ac9fad92-0fcb-4784-a30f-e8ece508484e";

  const req = {
    params: { id: validId },
  } as unknown as Request;

  const res = {
    locals: {},
  } as Response;

  let nextCalled = false;

  const next: NextFunction = () => {
    nextCalled = true;
  };

  middleware(req, res, next);

  assert.equal(nextCalled, true);
  assert.deepEqual(res.locals.validated, {
    params: { id: validId },
  });
});

test("validate returns structured errors and stops invalid requests", () => {
  const middleware = validate(
    z.object({
      email: z.string().email(),
    }),
  );

  const req = {
    body: { email: "not-an-email" },
  } as Request;

  let responseStatus = 0;
  let responseBody: unknown;

  const res = {
    locals: {},
    status(statusCode: number) {
      responseStatus = statusCode;
      return this;
    },
    json(body: unknown) {
      responseBody = body;
      return this;
    },
  } as unknown as Response;

  let nextCalled = false;

  const next: NextFunction = () => {
    nextCalled = true;
  };

  middleware(req, res, next);

  assert.equal(responseStatus, 400);
  assert.deepEqual(responseBody, {
    success: false,
    message: "Validation failed.",
    errors: [
      {
        field: "email",
        message: "Invalid email address",
      },
    ],
  });
  assert.equal(nextCalled, false);
});

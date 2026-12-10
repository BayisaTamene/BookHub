import assert from "node:assert/strict";
import { test } from "node:test";

import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from "./password-reset.schema.js";

const strongPassword = "BookHubSecure123!";
const validToken = "a".repeat(64);

test("forgot-password accepts and normalizes a valid email", () => {
  const result = forgotPasswordSchema.safeParse({
    email: " Reader@Example.com ",
  });

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.data.email, "reader@example.com");
  }
});

test("forgot-password rejects an invalid email", () => {
  assert.equal(
    forgotPasswordSchema.safeParse({ email: "invalid-email" }).success,
    false,
  );
});

test("forgot-password rejects an email exceeding 254 characters", () => {
  const email = `${"a".repeat(243)}@example.com`;

  assert.equal(forgotPasswordSchema.safeParse({ email }).success, false);
});

test("forgot-password rejects unexpected fields", () => {
  assert.equal(
    forgotPasswordSchema.safeParse({
      email: "reader@example.com",
      role: "ADMIN",
    }).success,
    false,
  );
});

test("reset-password accepts a valid token and strong password", () => {
  assert.equal(
    resetPasswordSchema.safeParse({
      token: validToken,
      newPassword: strongPassword,
    }).success,
    true,
  );
});

test("reset-password rejects a token with an incorrect length", () => {
  assert.equal(
    resetPasswordSchema.safeParse({
      token: "a".repeat(63),
      newPassword: strongPassword,
    }).success,
    false,
  );
});

test("reset-password rejects uppercase token characters", () => {
  assert.equal(
    resetPasswordSchema.safeParse({
      token: "A".repeat(64),
      newPassword: strongPassword,
    }).success,
    false,
  );
});

test("reset-password rejects non-hexadecimal token characters", () => {
  assert.equal(
    resetPasswordSchema.safeParse({
      token: "g".repeat(64),
      newPassword: strongPassword,
    }).success,
    false,
  );
});

test("reset-password rejects weak passwords", () => {
  assert.equal(
    resetPasswordSchema.safeParse({
      token: validToken,
      newPassword: "weakpassword123",
    }).success,
    false,
  );
});

test("reset-password rejects unexpected fields", () => {
  assert.equal(
    resetPasswordSchema.safeParse({
      token: validToken,
      newPassword: strongPassword,
      role: "ADMIN",
    }).success,
    false,
  );
});
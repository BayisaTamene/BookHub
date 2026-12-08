import assert from "node:assert/strict";
import { test } from "node:test";

import { passwordSchema, changePasswordSchema } from "./password.schema.js";
import { registerSchema } from "./register.schema.js";
import { loginSchema } from "./login.schema.js";

const strongPassword = "BookHubSecure123!";

test("accepts a strong password", () => {
  assert.equal(passwordSchema.safeParse(strongPassword).success, true);
});

test("rejects passwords shorter than 12 characters", () => {
  assert.equal(passwordSchema.safeParse("Abc123!").success, false);
});

test("rejects passwords without an uppercase letter", () => {
  assert.equal(passwordSchema.safeParse("bookhubsecure123!").success, false);
});

test("rejects passwords without a lowercase letter", () => {
  assert.equal(passwordSchema.safeParse("BOOKHUBSECURE123!").success, false);
});

test("rejects passwords without a number", () => {
  assert.equal(passwordSchema.safeParse("BookHubSecure!").success, false);
});

test("rejects passwords without a special character", () => {
  assert.equal(passwordSchema.safeParse("BookHubSecure123").success, false);
});

test("rejects passwords exceeding 128 characters", () => {
  const longPassword = `Aa1!${"b".repeat(125)}`;
  assert.equal(passwordSchema.safeParse(longPassword).success, false);
});

test("registration accepts a strong password", () => {
  const result = registerSchema.safeParse({
    name: "Test Reader",
    email: "reader@example.com",
    password: strongPassword,
  });

  assert.equal(result.success, true);
});

test("registration rejects a weak password", () => {
  const result = registerSchema.safeParse({
    name: "Test Reader",
    email: "reader@example.com",
    password: "weakpassword123",
  });

  assert.equal(result.success, false);
});

test("password change accepts a strong new password", () => {
  const result = changePasswordSchema.safeParse({
    currentPassword: "OldPassword123!",
    newPassword: strongPassword,
  });

  assert.equal(result.success, true);
});

test("password change rejects reusing the current password", () => {
  const result = changePasswordSchema.safeParse({
    currentPassword: strongPassword,
    newPassword: strongPassword,
  });

  assert.equal(result.success, false);
});

test("login continues accepting existing passwords without new complexity rules", () => {
  const result = loginSchema.safeParse({
    email: "reader@example.com",
    password: "oldpassword",
  });

  assert.equal(result.success, true);
});
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import express from "express";
import { test } from "node:test";

import {
  loginRateLimiter,
  registrationRateLimiter,
} from "./auth-rate-limit.middleware.js";

test("authentication rate limiters enforce their configured limits", async () => {
  const app = express();

  app.post("/login-success", loginRateLimiter, (_req, res) => {
    res.sendStatus(200);
  });

  app.post("/login-failure", loginRateLimiter, (_req, res) => {
    res.sendStatus(401);
  });

  app.post("/register", registrationRateLimiter, (_req, res) => {
    res.sendStatus(400);
  });

  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");

  try {
    const address = server.address();

    assert.ok(address && typeof address !== "string");

    const baseUrl = `http://127.0.0.1:${address.port}`;

    // Successful logins should not consume the failure allowance.
    for (let i = 0; i < 12; i++) {
      const response = await fetch(`${baseUrl}/login-success`, {
        method: "POST",
      });

      assert.equal(response.status, 200);
      await response.text();
    }

    // Ten failed attempts are allowed; the eleventh is rejected.
    for (let i = 0; i < 10; i++) {
      const response = await fetch(`${baseUrl}/login-failure`, {
        method: "POST",
      });

      assert.equal(response.status, 401);
      await response.text();
    }

    const blockedLogin = await fetch(`${baseUrl}/login-failure`, {
      method: "POST",
    });

    assert.equal(blockedLogin.status, 429);
    assert.equal(blockedLogin.headers.get("retry-after"), "300");
    await blockedLogin.text();

    // The same IP must remain blocked during the lockout.
    const repeatedBlockedLogin = await fetch(`${baseUrl}/login-failure`, {
      method: "POST",
    });

    assert.equal(repeatedBlockedLogin.status, 429);

    const loginRetryAfter = Number(
      repeatedBlockedLogin.headers.get("retry-after"),
    );

    assert.ok(loginRetryAfter > 0 && loginRetryAfter <= 300);
    await repeatedBlockedLogin.text();

    // Five registration attempts are allowed; the sixth is rejected.
    for (let i = 0; i < 5; i++) {
      const response = await fetch(`${baseUrl}/register`, {
        method: "POST",
      });

      assert.equal(response.status, 400);
      await response.text();
    }

    const blockedRegistration = await fetch(`${baseUrl}/register`, {
      method: "POST",
    });

    assert.equal(blockedRegistration.status, 429);
    assert.equal(blockedRegistration.headers.get("retry-after"), "300");
    await blockedRegistration.text();

    // The same IP must remain blocked during the lockout.
    const repeatedBlockedRegistration = await fetch(`${baseUrl}/register`, {
      method: "POST",
    });

    assert.equal(repeatedBlockedRegistration.status, 429);

    const registrationRetryAfter = Number(
      repeatedBlockedRegistration.headers.get("retry-after"),
    );

    assert.ok(registrationRetryAfter > 0 && registrationRetryAfter <= 300);
    await repeatedBlockedRegistration.text();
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

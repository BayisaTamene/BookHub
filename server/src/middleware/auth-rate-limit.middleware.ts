import { rateLimit } from "express-rate-limit";
import type { RequestHandler } from "express";

const LOCKOUT_DURATION_MS = 5 * 60 * 1000;

interface RateLimiterConfig {
  windowMs: number;
  limit: number;
  skipSuccessfulRequests?: boolean;
  message: {
    success: false;
    message: string;
  };
}

function createAuthRateLimiter({
  windowMs,
  limit,
  skipSuccessfulRequests = false,
  message,
}: RateLimiterConfig) {
  const blockedUntilByIp = new Map<string, number>();

  const limiter = rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests,
    handler: (req, res) => {
      const ip = req.ip;

      if (ip) {
        const now = Date.now();

        // Remove expired lockout entries to prevent stale entries accumulating.
        for (const [blockedIp, expiresAt] of blockedUntilByIp) {
          if (expiresAt <= now) {
            blockedUntilByIp.delete(blockedIp);
          }
        }

        blockedUntilByIp.set(ip, now + LOCKOUT_DURATION_MS);
      }

      res.setHeader("Retry-After", String(LOCKOUT_DURATION_MS / 1000));

      res.status(429).json(message);
    },
  });

  const middleware: RequestHandler = (req, res, next) => {
    const ip = req.ip;
    const blockedUntil = ip ? blockedUntilByIp.get(ip) : undefined;

    if (blockedUntil && blockedUntil > Date.now()) {
      const remainingSeconds = Math.ceil((blockedUntil - Date.now()) / 1000);

      res.setHeader("Retry-After", String(remainingSeconds));
      res.status(429).json(message);
      return;
    }

    if (ip && blockedUntil) {
      blockedUntilByIp.delete(ip);
    }

    limiter(req, res, next);
  };
  return middleware;
}

export const loginRateLimiter = createAuthRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: "Too many login attempts. Please try again later.",
  },
});

export const registrationRateLimiter = createAuthRateLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  message: {
    success: false,
    message: "Too many registration attempts. Please try again later.",
  },
});

export const forgotPasswordRateLimiter = createAuthRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: {
    success: false,
    message: "Too many password-reset requests. Please try again later.",
  },
});

export const resetPasswordRateLimiter = createAuthRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: {
    success: false,
    message: "Too many password-reset attempts. Please try again later.",
  },
});

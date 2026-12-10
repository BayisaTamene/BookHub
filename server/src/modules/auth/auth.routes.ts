import { Router } from "express";
import {
  login,
  logout,
  me,
  register,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
} from "./auth.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  loginRateLimiter,
  registrationRateLimiter,
  forgotPasswordRateLimiter,
  resetPasswordRateLimiter,
} from "../../middleware/auth-rate-limit.middleware.js";
import { registerSchema } from "../validation/register.schema.js";
import { loginSchema } from "../validation/login.schema.js";
import { updateProfileSchema } from "../validation/profile.schema.js";
import { changePasswordSchema } from "../validation/password.schema.js";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validation/password-reset.schema.js";

const router = Router();

router.post(
  "/register",
  registrationRateLimiter,
  validate(registerSchema),
  register,
);

router.post("/login", loginRateLimiter, validate(loginSchema), login);

// Request a password-reset email.
router.post(
  "/forgot-password",
  forgotPasswordRateLimiter,
  validate(forgotPasswordSchema),
  forgotPassword,
);

// Reset a password using a valid reset token.
router.post(
  "/reset-password",
  resetPasswordRateLimiter,
  validate(resetPasswordSchema),
  resetPassword,
);

router.post("/logout", logout);

router.get("/me", authenticate, me);

router.patch(
  "/profile",
  authenticate,
  validate(updateProfileSchema),
  updateProfile,
);

router.patch(
  "/password",
  authenticate,
  validate(changePasswordSchema),
  changePassword,
);

export { router as authRouter };

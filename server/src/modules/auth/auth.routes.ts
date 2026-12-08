import { Router } from "express";
import {
  login,
  logout,
  me,
  register,
  updateProfile,
  changePassword,
} from "./auth.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  loginRateLimiter,
  registrationRateLimiter,
} from "../../middleware/auth-rate-limit.middleware.js";
import { registerSchema } from "../validation/register.schema.js";
import { loginSchema } from "../validation/login.schema.js";
import { updateProfileSchema } from "../validation/profile.schema.js";
import { changePasswordSchema } from "../validation/password.schema.js";

const router = Router();

router.post(
  "/register",
  registrationRateLimiter,
  validate(registerSchema),
  register,
);

router.post("/login", loginRateLimiter, validate(loginSchema), login);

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

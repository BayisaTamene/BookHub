import type { Request, Response, NextFunction } from "express";
import { createHash, randomBytes } from "node:crypto";
import { sendPasswordResetEmail } from "./email.service.js";
import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../config/prisma.js";
import { hashPassword, verifyPassword } from "../../utils/password.js";
import { env } from "../../config/env.js";

//Registration

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const passwordHash = await hashPassword(req.body.password);

    const user = await prisma.user.create({
      data: {
        name: req.body.name,
        email: req.body.email,
        passwordHash,
        role: "READER",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    res.status(201).json({
      success: true,
      message: "Account registered successfully.",
      data: user,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
      return;
    }

    next(error);
  }
};

//Login

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const user = await prisma.user.findFirst({
      where: {
        email: req.body.email,
      },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        role: true,
        createdAt: true,
      },
    });

    // Use the same response for unknown emails and incorrect passwords.
    if (
      !user ||
      !(await verifyPassword(req.body.password, user.passwordHash))
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
      return;
    }

    // Regenerate the session to prevent session fixation.
    await new Promise<void>((resolve, reject) => {
      req.session.regenerate((error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    // Associate the authenticated user with the new session.
    req.session.userId = user.id;

    // Persist the session before sending the response.
    await new Promise<void>((resolve, reject) => {
      req.session.save((error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    res.status(200).json({
      success: true,
      message: "Login successful.",
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Logout

export const logout = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    // Destroy the user's server-side session.
    await new Promise<void>((resolve, reject) => {
      req.session.destroy((error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    // Remove the session cookie from the browser.
    res.clearCookie("bookhub.sid", {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    res.status(200).json({
      success: true,
      message: "Logout successful.",
    });
  } catch (error) {
    next(error);
  }
};

// Return the currently authenticated user's information.
export const me = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    res.status(200).json({
      success: true,
      data: req.user,
    });
  } catch (error) {
    next(error);
  }
};
// Update the authenticated user's profile name.
export const updateProfile = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    // The authenticate middleware must provide the current user.
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const user = await prisma.user.update({
      where: {
        id: req.user.id,
      },
      data: {
        name: req.body.name,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// Change the authenticated user's password.
export const changePassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const userId = req.user.id;

    // Retrieve the existing password hash.
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    // Verify the current password before allowing a change.
    const isCurrentPasswordValid = await verifyPassword(
      req.body.currentPassword,
      user.passwordHash,
    );

    if (!isCurrentPasswordValid) {
      res.status(400).json({
        success: false,
        message: "Current password is incorrect.",
      });
      return;
    }

    // Hash the new password using the existing Argon2id utility.
    const newPasswordHash = await hashPassword(req.body.newPassword);

    // Update the password and invalidate other sessions atomically.
    // Update the password and invalidate all sessions atomically.
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { passwordHash: newPasswordHash },
      });

      await tx.$executeRaw`
    DELETE FROM "session"
    WHERE "sess"->>'userId' = ${userId}
  `;
    });

    res.status(200).json({
      success: true,
      message: "Password changed successfully.",
    });
  } catch (error) {
    next(error);
  }
};

// Request a password-reset link for an account.
export const forgotPassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const email = req.body.email as string;

    // Always use the same response to prevent account enumeration.
    const successResponse = {
      success: true,
      message:
        "If an account exists with that email, a password-reset link will be sent.",
    };

    const user = await prisma.user.findFirst({
      where: { email },
      select: { id: true, email: true },
    });

    // Do not reveal whether the email belongs to a registered account.
    if (!user) {
      res.status(200).json(successResponse);
      return;
    }

    // Generate a secure, unpredictable 32-byte token.
    const resetToken = randomBytes(32).toString("hex");

    // Store only the SHA-256 hash, never the original token.
    const tokenHash = createHash("sha256").update(resetToken).digest("hex");

    // The reset link expires after 30 minutes.
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    // Replace any previous reset token for this user.
    await prisma.passwordResetToken.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
      update: {
        tokenHash,
        expiresAt,
        createdAt: new Date(),
      },
    });

    // Construct the frontend reset link.
    const resetUrl = new URL("/reset-password", env.CLIENT_URL);
    resetUrl.searchParams.set("token", resetToken);

    // Send the reset link through Resend.

    // Send the reset link through Resend.
    try {
      await sendPasswordResetEmail(user.email, resetUrl.toString());
    } catch {
      // Remove this token if delivery fails.
      // Match the hash so a newer reset request is not accidentally deleted.
      try {
        await prisma.passwordResetToken.deleteMany({
          where: {
            userId: user.id,
            tokenHash,
          },
        });
      } catch {
        console.error(
          "Failed to clean up an undelivered password-reset token.",
        );
      }

      // Do not expose email-provider errors or account existence.
      console.error("Password-reset email delivery failed.");
    }

    // Keep the response identical for known and unknown email addresses.
    res.status(200).json(successResponse);
  } catch (error) {
    next(error);
  }
};

// Reset a user's password using a valid, single-use reset token.
export const resetPassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    // Hash the supplied token to locate its database record.
    const tokenHash = createHash("sha256")
      .update(req.body.token as string)
      .digest("hex");

    const now = new Date();

    // Find an unexpired reset token.
    const resetRecord = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
      },
    });

    if (!resetRecord || resetRecord.expiresAt <= now) {
      res.status(400).json({
        success: false,
        message: "Invalid or expired password-reset link.",
      });
      return;
    }

    // Hash the new password using the existing Argon2id utility.
    const newPasswordHash = await hashPassword(req.body.newPassword);

    // Consume the token, update the password, and invalidate all sessions
    // inside one transaction so partial changes cannot be committed.
    const resetSucceeded = await prisma.$transaction(async (tx) => {
      const consumedToken = await tx.passwordResetToken.deleteMany({
        where: {
          id: resetRecord.id,
          userId: resetRecord.userId,
          tokenHash,
          expiresAt: { gt: new Date() },
        },
      });

      // Another request may already have consumed the token.
      if (consumedToken.count !== 1) {
        return false;
      }

      await tx.user.update({
        where: { id: resetRecord.userId },
        data: { passwordHash: newPasswordHash },
      });

      // Invalidate every existing session for this user.
      await tx.$executeRaw`
        DELETE FROM "session"
        WHERE "sess"->>'userId' = ${resetRecord.userId}
      `;

      return true;
    });

    if (!resetSucceeded) {
      res.status(400).json({
        success: false,
        message: "Invalid or expired password-reset link.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Password reset successfully. Please log in again.",
    });
  } catch (error) {
    next(error);
  }
};

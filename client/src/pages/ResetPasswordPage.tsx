import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { api } from "../lib/api";

interface ResetPasswordResponse {
  success: boolean;
  message: string;
}

function ResetPasswordPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Capture the reset token before removing it from the URL.
  const [token] = useState(() => searchParams.get("token") ?? "");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const navigate = useNavigate();

  // Remove the sensitive token from the browser URL after capturing it.
  useEffect(() => {
    if (!searchParams.has("token")) return;

    const cleanedParams = new URLSearchParams(searchParams);
    cleanedParams.delete("token");

    setSearchParams(cleanedParams, { replace: true });
  }, [searchParams, setSearchParams]);

  // Read the one-time token supplied in the password-reset email.

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    const newPassword = formData.get("newPassword") as string;
    const confirmPassword = formData.get("confirmPassword") as string;

    setMessage("");
    setError("");

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await api.post<ResetPasswordResponse>(
        "/auth/reset-password",
        { token, newPassword },
      );

      setMessage(response.message);

      // Return to login after the password has been successfully reset.
      navigate("/login", {
        replace: true,
        state: { message: response.message },
      });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to reset your password. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!token) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-8 sm:px-6 sm:py-12 dark:bg-slate-950">
        <div className="w-full max-w-md rounded-2xl bg-white p-5 text-center shadow-sm sm:p-8 dark:bg-slate-900">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">
            {" "}
            Invalid Reset Link
          </h1>

          <p className="mt-3 text-gray-600 dark:text-slate-300">
            This password-reset link is missing its token. Please request a new
            one.
          </p>

          <Link
            to="/forgot-password"
            className="mt-6 inline-block font-semibold text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Request a New Reset Link
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-8 sm:px-6 sm:py-12 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-sm sm:p-8 dark:bg-slate-900">
        <div className="mb-8 text-center">
          <h1 className="break-words text-2xl font-bold text-gray-900 sm:text-3xl dark:text-slate-100">
            Reset Your Password
          </h1>

          <p className="mt-2 text-gray-600 dark:text-slate-300">
            Choose a new password for your BookHub account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="newPassword"
              className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300"
            >
              New Password
            </label>

            <input
              id="newPassword"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:ring-blue-900"
            />

            <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
              {" "}
              Use 12–128 characters with uppercase, lowercase, a number, and a
              special character.
            </p>
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300"
            >
              Confirm New Password
            </label>

            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:ring-blue-900"
            />
          </div>

          {message && (
            <p
              role="status"
              className="text-sm text-green-600 dark:text-green-400"
            >
              {" "}
              {message}
            </p>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {" "}
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Resetting..." : "Reset Password"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600 dark:text-slate-300">
          {" "}
          Remember your password?{" "}
          <Link
            to="/login"
            className="font-semibold text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Sign In
          </Link>
        </p>
      </div>
    </main>
  );
}

export default ResetPasswordPage;

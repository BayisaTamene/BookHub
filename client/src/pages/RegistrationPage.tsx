import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";

import { authApi } from "../lib/auth";

function RegisterPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const navigate = useNavigate();

  const passwordRequirements = {
    minLength: password.length >= 12,
    maxLength: password.length <= 128,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    specialCharacter: /[^A-Za-z0-9]/.test(password),
  };

  const isPasswordStrong = Object.values(passwordRequirements).every(Boolean);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Prevent submitting while another registration request is in progress.
    if (isSubmitting) return;

    if (!isPasswordStrong) {
      setMessage("Please ensure your password meets all the requirements.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    // Read name and email directly from the submitted form.
    const formData = new FormData(event.currentTarget);

    const name = (formData.get("fullName") as string).trim();
    const email = (formData.get("email") as string).trim();

    setMessage("");
    setIsSubmitting(true);

    try {
      // Send the registration data to the existing backend API.
      await authApi.register({ name, email, password });

      // Registration doesn't create a login session.
      // Redirect to login and pass a success message.
      navigate("/login", {
        state: { message: "Account created successfully. Please sign in." },
      });
    } catch (error) {
      // Display the API error, such as an already registered email.
      setMessage(
        error instanceof Error
          ? error.message
          : "Registration failed. Please try again.",
      );
    } finally {
      // Re-enable the button after the request completes.
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-8 sm:px-6 sm:py-12 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-sm sm:p-8 dark:bg-slate-900">
        <div className="mb-8 text-center">
          <h1 className="break-words text-2xl font-bold text-gray-900 sm:text-3xl dark:text-slate-100">
            Create Your Account
          </h1>

          <p className="mt-2 text-gray-600 dark:text-slate-300">
            Join BookHub and discover your next favorite book.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="fullName"
              className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300"
            >
              Full Name
            </label>

            <input
              id="fullName"
              name="fullName"
              type="text"
              minLength={2}
              maxLength={100}
              autoComplete="name"
              placeholder="Enter your full name"
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:ring-blue-900"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300"
            >
              Email Address
            </label>

            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              placeholder="Enter your email"
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:ring-blue-900"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300"
            >
              Password
            </label>

            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              placeholder="Create a password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:ring-blue-900"
            />
          </div>

          <div className="mt-3 space-y-1 text-xs">
            <p
              className={
                passwordRequirements.minLength
                  ? "text-green-600"
                  : "text-gray-500"
              }
            >
              ✓ At least 12 characters
            </p>
            <p
              className={
                passwordRequirements.minLength
                  ? "text-green-600 dark:text-green-400"
                  : "text-gray-500 dark:text-slate-400"
              }
            >
              ✓ No more than 128 characters
            </p>
            <p
              className={
                passwordRequirements.maxLength
                  ? "text-green-600 dark:text-green-400"
                  : "text-gray-500 dark:text-slate-400"
              }
            >
              ✓ One uppercase letter (A–Z)
            </p>
            <p
              className={
                passwordRequirements.lowercase
                  ? "text-green-600 dark:text-green-400"
                  : "text-gray-500 dark:text-slate-400"
              }
            >
              ✓ One lowercase letter (a–z)
            </p>
            <p
              className={
                passwordRequirements.number
                  ? "text-green-600 dark:text-green-400"
                  : "text-gray-500 dark:text-slate-400"
              }
            >
              ✓ One number (0–9)
            </p>
            <p
              className={
                passwordRequirements.number
                  ? "text-green-600 dark:text-green-400"
                  : "text-gray-500 dark:text-slate-400"
              }
            >
              ✓ One special character (!@#$...)
            </p>
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300"
            >
              Confirm Password
            </label>

            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              placeholder="Confirm your password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:ring-blue-900"
            />
          </div>

          {message && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600 dark:text-slate-300">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}

export default RegisterPage;

import { useState } from "react";
import { NavLink } from "react-router";
import { Moon, Sun } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import ConfirmDialog from "./ConfirmDialog";
import { useTheme } from "../context/ThemeContext";

function Navbar() {
  const { user, isLoading, authError, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // End the server session and update the shared authentication state.
  async function handleLogout(): Promise<boolean> {
    if (isLoggingOut) return false;

    setIsLoggingOut(true);
    setLogoutError("");

    try {
      await logout();
      return true;
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Logout failed. Please try again.",
      );
      return false;
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        {/* BookHub logo */}
        {/* BookHub logo */}
        <NavLink
          to="/"
          className="text-2xl font-bold text-blue-600 dark:text-blue-400"
        >
          {" "}
          BookHub
        </NavLink>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setIsMenuOpen((previous) => !previous)}
          aria-label={
            isMenuOpen ? "Close navigation menu" : "Open navigation menu"
          }
          aria-expanded={isMenuOpen}
          aria-controls="mobile-navigation"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
        >
          {isMenuOpen ? (
            <span aria-hidden="true" className="text-2xl leading-none">
              &times;
            </span>
          ) : (
            <span aria-hidden="true" className="text-2xl leading-none">
              &#9776;
            </span>
          )}
        </button>

        {/* Main navigation links */}
        <div className="hidden items-center gap-6 lg:flex">
          <NavLink
            to="/"
            className={({ isActive }) =>
              isActive
                ? "font-semibold text-blue-600"
                : "text-slate-600 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
            }
          >
            Home
          </NavLink>

          <NavLink
            to="/explore"
            className={({ isActive }) =>
              isActive
                ? "font-semibold text-blue-600"
                : "text-slate-600 hover:text-blue-600 dark:text-slate-300"
            }
          >
            Explore
          </NavLink>
        </div>

        {/* Authentication navigation */}
        <div className="hidden items-center gap-4 lg:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"
            }
            aria-pressed={theme === "dark"}
            title={
              theme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"
            }
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {theme === "dark" ? (
              <Sun size={20} aria-hidden="true" />
            ) : (
              <Moon size={20} aria-hidden="true" />
            )}
          </button>
          {isLoading ? (
            <span className="text-sm text-slate-500 dark:text-slate-400">
              Checking session...
            </span>
          ) : authError ? (
            <span
              role="alert"
              className="text-sm text-red-600 dark:text-red-400"
            >
              Session unavailable
            </span>
          ) : user ? (
            <>
              {user.role === "ADMIN" && (
                <>
                  <NavLink
                    to="/admin/books"
                    className={({ isActive }) =>
                      isActive
                        ? "text-sm font-semibold text-blue-600"
                        : "text-sm font-medium text-slate-600 transition hover:text-blue-600 dark:text-slate-300"
                    }
                  >
                    Manage Books
                  </NavLink>

                  <NavLink
                    to="/admin/books/upload"
                    className={({ isActive }) =>
                      isActive
                        ? "text-sm font-semibold text-blue-600"
                        : "text-sm font-medium text-slate-600 transition hover:text-blue-600 dark:text-slate-300"
                    }
                  >
                    Upload Book
                  </NavLink>
                </>
              )}
              <NavLink
                to="/favorites"
                className={({ isActive }) =>
                  isActive
                    ? "text-sm font-semibold text-blue-600"
                    : "text-sm font-medium text-slate-600 transition hover:text-blue-600 dark:text-slate-300"
                }
              >
                My Favorites
              </NavLink>
              <NavLink
                to="/profile"
                className="text-sm font-medium text-slate-700 transition hover:text-blue-600 dark:text-slate-200"
              >
                Hello, {user.name}
              </NavLink>

              <button
                type="button"
                onClick={() => setIsLogoutDialogOpen(true)}
                disabled={isLoggingOut}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoggingOut ? "Signing Out..." : "Logout"}
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className="font-medium text-slate-600 hover:text-blue-600 dark:text-slate-300"
              >
                Sign In
              </NavLink>

              <NavLink
                to="/register"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Create Account
              </NavLink>
            </>
          )}
        </div>
      </nav>

      {/* Mobile navigation menu */}
      {isMenuOpen && (
        <div
          id="mobile-navigation"
          className="absolute left-0 right-0 top-full z-40 border-t border-slate-200 bg-white px-4 py-4 shadow-lg sm:px-6 lg:hidden dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="flex flex-col gap-1">
            <NavLink
              to="/"
              onClick={() => setIsMenuOpen(false)}
              className="min-h-11 rounded-lg px-4 py-3 text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Home
            </NavLink>

            <NavLink
              to="/explore"
              onClick={() => setIsMenuOpen(false)}
              className="min-h-11 rounded-lg px-4 py-3 text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Explore
            </NavLink>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "Switch to light theme"
                  : "Switch to dark theme"
              }
              aria-pressed={theme === "dark"}
              className="flex min-h-11 items-center gap-3 rounded-lg px-4 py-3 text-left text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? (
                <Sun size={20} aria-hidden="true" />
              ) : (
                <Moon size={20} aria-hidden="true" />
              )}

              {theme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"}
            </button>

            <div className="my-2 border-t border-slate-200 dark:border-slate-700" />

            {isLoading ? (
              <p className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
                Checking authentication...
              </p>
            ) : authError ? (
              <p
                role="alert"
                className="px-4 py-3 text-sm text-red-600 dark:text-red-400"
              >
                {authError}
              </p>
            ) : user ? (
              <>
                {user.role === "ADMIN" && (
                  <>
                    <NavLink
                      to="/admin/books"
                      onClick={() => setIsMenuOpen(false)}
                      className="min-h-11 rounded-lg px-4 py-3 text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Manage Books
                    </NavLink>

                    <NavLink
                      to="/admin/books/upload"
                      onClick={() => setIsMenuOpen(false)}
                      className="min-h-11 rounded-lg px-4 py-3 text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Upload Book
                    </NavLink>
                  </>
                )}

                <NavLink
                  to="/favorites"
                  onClick={() => setIsMenuOpen(false)}
                  className="min-h-11 rounded-lg px-4 py-3 text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  My Favorites
                </NavLink>

                <NavLink
                  to="/profile"
                  onClick={() => setIsMenuOpen(false)}
                  className="min-h-11 rounded-lg px-4 py-3 text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Hello, {user.name}
                </NavLink>

                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    setIsLogoutDialogOpen(true);
                  }}
                  className="min-h-11 rounded-lg px-4 py-3 text-left text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <NavLink
                  to="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className="min-h-11 rounded-lg px-4 py-3 text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Sign In
                </NavLink>

                <NavLink
                  to="/register"
                  onClick={() => setIsMenuOpen(false)}
                  className="min-h-11 rounded-lg px-4 py-3 text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Create Account
                </NavLink>
              </>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={isLogoutDialogOpen}
        title="Confirm Logout"
        message="Are you sure you want to sign out of your BookHub account?"
        confirmLabel="Logout"
        confirmVariant="danger"
        isConfirming={isLoggingOut}
        error={logoutError}
        onConfirm={async () => {
          const succeeded = await handleLogout();

          if (succeeded) {
            setIsLogoutDialogOpen(false);
          }
        }}
        onCancel={() => setIsLogoutDialogOpen(false)}
      />
    </header>
  );
}

export default Navbar;

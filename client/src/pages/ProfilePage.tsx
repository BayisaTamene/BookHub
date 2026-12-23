import { useState } from "react";
import { useNavigate } from "react-router";

import { useAuth } from "../context/AuthContext";
import { authApi } from "../lib/auth";

function ProfilePage() {
  const { user, updateProfile, clearAuth } = useAuth();
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  // Keep the password-change form hidden until the user requests it.
  const [isPasswordFormOpen, setIsPasswordFormOpen] = useState(false);

  const passwordRequirements = {
    minLength: newPassword.length >= 12,
    maxLength: newPassword.length <= 128,
    uppercase: /[A-Z]/.test(newPassword),
    lowercase: /[a-z]/.test(newPassword),
    number: /[0-9]/.test(newPassword),
    specialCharacter: /[^A-Za-z0-9]/.test(newPassword),
  };

  const isPasswordStrong = Object.values(passwordRequirements).every(Boolean);

  // Handle the unlikely case where profile data is unavailable.
  if (!user) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-12 dark:bg-slate-950">
        <p className="text-slate-600 dark:text-slate-300">
          Profile information is unavailable.
        </p>{" "}
      </main>
    );
  }

  const currentUser = user;

  // Enter editing mode with the current saved name.
  function handleEdit() {
    setName(currentUser.name);
    setError("");
    setSuccess("");
    setIsEditing(true);
  }

  // Cancel editing without changing the saved profile.
  function handleCancel() {
    setName(currentUser.name);
    setError("");
    setIsEditing(false);
  }

  // Validate and save the updated profile name.
  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();

    if (trimmedName.length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    if (trimmedName.length > 100) {
      setError("Name cannot exceed 100 characters.");
      return;
    }

    if (trimmedName === currentUser.name) {
      setIsEditing(false);
      setError("");
      return;
    }

    setIsSaving(true);
    setError("");
    setSuccess("");

    try {
      await updateProfile(trimmedName);
      setName(trimmedName);
      setIsEditing(false);
      setSuccess("Your profile name has been updated successfully.");
    } catch {
      setError("Unable to update your profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  // Validate and submit a password change.
  async function handleChangePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isPasswordStrong) {
      setPasswordError(
        "Password must contain 12–128 characters, including uppercase and lowercase letters, a number, and a special character.",
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        "New password must be different from your current password.",
      );
      return;
    }

    setIsChangingPassword(true);
    setPasswordError("");
    setPasswordSuccess("");

    try {
      await authApi.changePassword({
        currentPassword,
        newPassword,
      });
      // Clear frontend authentication after the backend invalidates all sessions.
      clearAuth();

      // Redirect to login and explain why a new sign-in is required.
      navigate("/login", {
        replace: true,
        state: {
          message:
            "Your password has been changed successfully. Please sign in again.",
        },
      });
    } catch {
      setPasswordError(
        "Unable to change your password. Check your current password and try again.",
      );
    } finally {
      setIsChangingPassword(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 lg:py-12 dark:bg-slate-950">
      {/* Page heading */}
      <div className="mb-8">
        <h1 className="break-words text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">
          {" "}
          My Profile
        </h1>

        <p className="mt-2 text-slate-600 dark:text-slate-300">
          {" "}
          View and manage your BookHub account information.
        </p>
      </div>

      {/* Profile information */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-6">
        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-xl font-bold text-blue-600 dark:bg-blue-950 dark:text-blue-300">
            {user.name.charAt(0).toUpperCase()}
          </div>

          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              {" "}
              {user.name}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {user.role}
            </p>{" "}
          </div>
        </div>

        {success && (
          <p
            role="status"
            className="mb-5 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700 dark:bg-green-950 dark:text-green-300"
          >
            {success}
          </p>
        )}

        {isEditing ? (
          <form onSubmit={handleSave} className="space-y-5">
            <div>
              <label
                htmlFor="profile-name"
                className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Full name
              </label>

              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                minLength={2}
                maxLength={100}
                required
                disabled={isSaving}
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400 dark:focus:ring-blue-900 dark:disabled:bg-slate-700"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="text-sm text-red-600 dark:text-red-400"
              >
                {" "}
                {error}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? "Saving..." : "Save changes"}
              </button>

              <button
                type="button"
                onClick={handleCancel}
                disabled={isSaving}
                className="rounded-lg border border-slate-300 px-5 py-2.5 font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  {" "}
                  Full name
                </h3>
                <p className="mt-1 break-words text-slate-900 dark:text-slate-100">
                  {user.name}
                </p>{" "}
              </div>

              <div>
                <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  {" "}
                  Email address
                </h3>

                <p className="mt-1 break-all text-slate-900 dark:text-slate-100">
                  {user.email}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  {" "}
                  Account role
                </h3>
                <p className="mt-1 text-slate-900 dark:text-slate-100">
                  {user.role}
                </p>{" "}
              </div>
            </div>

            <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-700">
              {" "}
              <button
                type="button"
                onClick={handleEdit}
                className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700"
              >
                Edit profile
              </button>
            </div>
          </>
        )}
      </section>

      {/* Change password */}
      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-6">
        {" "}
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {" "}
            Change Password
          </h2>

          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {" "}
            Update your password to help keep your BookHub account secure.
          </p>
        </div>
        {passwordSuccess && (
          <p
            role="status"
            className="mb-5 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700 dark:bg-green-950 dark:text-green-300"
          >
            {passwordSuccess}
          </p>
        )}
        {!isPasswordFormOpen ? (
          // Keep the password form hidden until requested.
          <button
            type="button"
            onClick={() => {
              setPasswordError("");
              setIsPasswordFormOpen(true);
            }}
            className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700"
          >
            Change Password
          </button>
        ) : (
          <form onSubmit={handleChangePassword} className="space-y-5">
            {/* Keep all three existing password inputs and validation here. */}

            {/* Current password */}
            <div>
              <label
                htmlFor="current-password"
                className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Current password
              </label>

              <input
                id="current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                maxLength={128}
                required
                disabled={isChangingPassword}
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400 dark:focus:ring-blue-900 dark:disabled:bg-slate-700"
              />
            </div>

            {/* New password */}
            <div>
              <label
                htmlFor="new-password"
                className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                New password
              </label>

              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                minLength={12}
                maxLength={128}
                required
                disabled={isChangingPassword}
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400 dark:focus:ring-blue-900 dark:disabled:bg-slate-700"
              />

              <div className="mt-3 space-y-1 text-xs">
                <p
                  className={
                    passwordRequirements.minLength
                      ? "text-green-600 dark:text-green-400"
                      : "text-slate-500 dark:text-slate-400"
                  }
                >
                  ✓ At least 12 characters
                </p>
                <p
                  className={
                    passwordRequirements.maxLength
                      ? "text-green-600 dark:text-green-400"
                      : "text-slate-500 dark:text-slate-400"
                  }
                >
                  ✓ No more than 128 characters
                </p>
                <p
                  className={
                    passwordRequirements.uppercase
                      ? "text-green-600 dark:text-green-400"
                      : "text-slate-500 dark:text-slate-400"
                  }
                >
                  ✓ One uppercase letter (A–Z)
                </p>
                <p
                  className={
                    passwordRequirements.lowercase
                      ? "text-green-600 dark:text-green-400"
                      : "text-slate-500 dark:text-slate-400"
                  }
                >
                  ✓ One lowercase letter (a–z)
                </p>
                <p
                  className={
                    passwordRequirements.number
                      ? "text-green-600 dark:text-green-400"
                      : "text-slate-500 dark:text-slate-400"
                  }
                >
                  ✓ One number (0–9)
                </p>
                <p
                  className={
                    passwordRequirements.specialCharacter
                      ? "text-green-600 dark:text-green-400"
                      : "text-slate-500 dark:text-slate-400"
                  }
                >
                  ✓ One special character (!@#$...)
                </p>
              </div>
            </div>

            {/* Confirm new password */}
            <div>
              <label
                htmlFor="confirm-password"
                className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Confirm new password
              </label>

              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                minLength={12}
                maxLength={128}
                required
                disabled={isChangingPassword}
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400 dark:focus:ring-blue-900 dark:disabled:bg-slate-700"
              />
            </div>

            {passwordError && (
              <p
                role="alert"
                className="text-sm text-red-600 dark:text-red-400"
              >
                {" "}
                {passwordError}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={isChangingPassword}
                className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isChangingPassword
                  ? "Changing password..."
                  : "Save new password"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setCurrentPassword("");
                  setNewPassword("");
                  setConfirmPassword("");
                  setPasswordError("");
                  setIsPasswordFormOpen(false);
                }}
                disabled={isChangingPassword}
                className="rounded-lg border border-slate-300 px-5 py-2.5 font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}

export default ProfilePage;

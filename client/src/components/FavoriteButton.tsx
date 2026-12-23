import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Heart } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useFavorites } from "../context/FavoritesContext";

interface FavoriteButtonProps {
  bookId: string;
  className?: string;
}

function FavoriteButton({ bookId, className = "" }: FavoriteButtonProps) {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const { isFavorite, isProcessing, toggleFavorite } = useFavorites();

  const navigate = useNavigate();
  const location = useLocation();

  const [actionError, setActionError] = useState("");

  const favorite = isFavorite(bookId);
  const processing = isProcessing(bookId);

  async function handleClick() {
    if (isAuthLoading || processing) return;

    setActionError("");

    if (!isAuthenticated) {
      navigate("/login", {
        state: { from: location },
      });
      return;
    }

    const errorMessage = await toggleFavorite(bookId);

    if (errorMessage) {
      setActionError(errorMessage);
    }
  }

  return (
    <div className="inline-flex flex-col items-center">
      <button
        type="button"
        onClick={handleClick}
        disabled={isAuthLoading || processing}
        aria-label={favorite ? "Remove from favorites" : "Add to favorites"}
        aria-pressed={favorite}
        title={favorite ? "Remove from favorites" : "Add to favorites"}
        className={`inline-flex items-center justify-center rounded-full p-2 transition
          hover:bg-red-50 dark:hover:bg-red-950 focus:outline-none focus:ring-2 focus:ring-red-400
          disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      >
        <Heart
          size={22}
          fill={favorite ? "currentColor" : "none"}
          className={
            favorite
              ? "text-red-600"
              : "text-gray-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
          }
        />
      </button>

      {actionError && (
        <span
          role="alert"
          className="mt-1 text-xs text-red-600 dark:text-red-400"
        >
          {actionError}
        </span>
      )}
    </div>
  );
}

export default FavoriteButton;

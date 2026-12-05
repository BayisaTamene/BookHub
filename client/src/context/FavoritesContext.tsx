import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { ApiError } from "../lib/api";
import {
  addFavorite as addFavoriteRequest,
  getFavorites,
  removeFavorite as removeFavoriteRequest,
} from "../lib/favorites";
import { useAuth } from "./AuthContext";

interface FavoritesContextValue {
  favoriteIds: Set<string>;
  isLoading: boolean;
  error: string | null;
  isFavorite: (bookId: string) => boolean;
  isProcessing: (bookId: string) => boolean;
  toggleFavorite: (bookId: string) => Promise<string | null>;
}

const FavoritesContext = createContext<FavoritesContextValue | undefined>(
  undefined,
);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: isAuthLoading, authError } = useAuth();

  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [processingIds, setProcessingIds] = useState<Set<string>>(
    () => new Set(),
  );

  // Identifies the user whose favorite state is currently being managed.
  const ownerIdRef = useRef<string | null>(null);

  // Prevents responses from an older session from updating current state.
  const requestVersionRef = useRef(0);

  useEffect(() => {
    const requestVersion = ++requestVersionRef.current;

    // Wait until authentication has been checked successfully.
    if (isAuthLoading || authError) {
      setFavoriteIds(new Set());
      setProcessingIds(new Set());
      setIsLoading(false);
      setError(null);
      ownerIdRef.current = null;
      return;
    }

    // Clear user-specific data when nobody is signed in.
    if (!user) {
      setFavoriteIds(new Set());
      setProcessingIds(new Set());
      setIsLoading(false);
      setError(null);
      ownerIdRef.current = null;
      return;
    }

    // Never retain another user's favorites.
    if (ownerIdRef.current !== user.id) {
      setFavoriteIds(new Set());
      setProcessingIds(new Set());
      setError(null);
    }

    const userId = user.id;

    ownerIdRef.current = userId;
    setIsLoading(true);

    async function loadFavorites() {
      try {
        const response = await getFavorites();

        if (
          requestVersion !== requestVersionRef.current ||
          ownerIdRef.current !== userId
        ) {
          return;
        }

        setFavoriteIds(
          new Set(response.data.favorites.map((favorite) => favorite.book.id)),
        );
        setError(null);
      } catch {
        if (
          requestVersion !== requestVersionRef.current ||
          ownerIdRef.current !== userId
        ) {
          return;
        }

        setError("Unable to load your favorites. Please try again.");
      } finally {
        if (
          requestVersion === requestVersionRef.current &&
          ownerIdRef.current === userId
        ) {
          setIsLoading(false);
        }
      }
    }

    void loadFavorites();

    return () => {
      if (requestVersion === requestVersionRef.current) {
        requestVersionRef.current += 1;
      }
    };
  }, [user, isAuthLoading, authError]);

  const isFavorite = useCallback(
    (bookId: string) => favoriteIds.has(bookId),
    [favoriteIds],
  );

  const isProcessing = useCallback(
    (bookId: string) => processingIds.has(bookId),
    [processingIds],
  );

  const toggleFavorite = useCallback(
    async (bookId: string): Promise<string | null> => {
      if (!user || ownerIdRef.current !== user.id) {
        return "Please sign in to update your favorites.";
      }

      if (processingIds.has(bookId)) {
        return "This favorite is already being updated.";
      }

      const wasFavorite = favoriteIds.has(bookId);

      setProcessingIds((current) => new Set(current).add(bookId));
      setError(null);

      try {
        if (wasFavorite) {
          await removeFavoriteRequest(bookId);
        } else {
          await addFavoriteRequest(bookId);
        }

        // Do not update a different user's state after a session change.
        if (ownerIdRef.current !== user.id) {
          return "Your session changed. Please try again.";
        }

        setFavoriteIds((current) => {
          const updated = new Set(current);

          if (wasFavorite) {
            updated.delete(bookId);
          } else {
            updated.add(bookId);
          }

          return updated;
        });

        return null;
      } catch (requestError) {
        const message =
          requestError instanceof ApiError && requestError.status === 401
            ? "Your session has expired. Please sign in again."
            : "Unable to update your favorites. Please try again.";

        if (ownerIdRef.current === user.id) {
          setError(message);
        }

        return message;
      } finally {
        if (ownerIdRef.current === user.id) {
          setProcessingIds((current) => {
            const updated = new Set(current);
            updated.delete(bookId);
            return updated;
          });
        }
      }
    },
    [user, favoriteIds, processingIds],
  );

  return (
    <FavoritesContext.Provider
      value={{
        favoriteIds,
        isLoading,
        error,
        isFavorite,
        isProcessing,
        toggleFavorite,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextValue {
  const context = useContext(FavoritesContext);

  if (context === undefined) {
    throw new Error("useFavorites must be used within a FavoritesProvider.");
  }

  return context;
}

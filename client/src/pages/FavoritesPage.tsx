import { useEffect, useState } from "react";

import CatalogBookCard from "../components/CatalogBookCard";
import { getFavorites } from "../lib/favorites";
import type { FavoriteBook } from "../types/favorites";
import { useFavorites } from "../context/FavoritesContext";

function FavoritesPage() {
  const { favoriteIds, isLoading: isFavoritesLoading } = useFavorites();

  const [books, setBooks] = useState<FavoriteBook[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchFavorites() {
      try {
        setIsLoading(true);
        setError("");

        const response = await getFavorites();

        if (active) {
          setBooks(response.data.favorites.map((favorite) => favorite.book));
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your favorites.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void fetchFavorites();

    return () => {
      active = false;
    };
  }, []);

  // Keep the displayed list synchronized with confirmed favorite changes.
  const visibleBooks = books.filter((book) => favoriteIds.has(book.id));

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 dark:bg-slate-950 sm:px-6 sm:py-10 lg:py-12">
      {" "}
      <div className="mx-auto max-w-7xl">
        <div className="mb-10">
          <h1 className="break-words text-2xl font-bold tracking-tight text-gray-900 dark:text-slate-100 sm:text-3xl">
            {" "}
            My Favorites
          </h1>

          <p className="mt-2 text-gray-600 dark:text-slate-300">
            {" "}
            Your saved books, all in one place.
          </p>
        </div>

        {isLoading || isFavoritesLoading ? (
          <p className="mx-auto max-w-2xl break-words py-12 text-center text-gray-500 dark:text-slate-400">
            {" "}
            Loading your favorites...
          </p>
        ) : error ? (
          <p
            className="py-12 text-center text-red-600 dark:text-red-400"
            role="alert"
          >
            {" "}
            {error}
          </p>
        ) : visibleBooks.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {visibleBooks.map((book) => (
              <CatalogBookCard key={book.id} book={book} />
            ))}
          </div>
        ) : (
          <p className="py-12 text-center text-gray-500 dark:text-slate-400">
            {" "}
            You haven't saved any books yet. Explore the catalog and select the
            heart icon to add books to your favorites.
          </p>
        )}
      </div>
    </main>
  );
}

export default FavoritesPage;

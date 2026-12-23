import { Link } from "react-router";

import type { Book } from "../types/books";
import FavoriteButton from "./FavoriteButton";

type CatalogBookCardProps = {
  book: Pick<Book, "id" | "title" | "authors" | "category" | "coverImageUrl">;
};

function CatalogBookCard({ book }: CatalogBookCardProps) {
  const authors = book.authors.map((item) => item.author.name).join(", ");

  return (
    <article className="relative overflow-hidden rounded-xl border border-gray-200 bg-white transition hover:-translate-y-1 hover:shadow-lg dark:border-slate-700 dark:bg-slate-800">
      <FavoriteButton
        bookId={book.id}
        className="bg-white/90 shadow-sm dark:bg-slate-700/90"
      />

      <Link to={`/books/${book.id}`} className="group block">
        <div className="flex h-48 items-center justify-center overflow-hidden bg-gray-100 dark:bg-slate-700 sm:h-56">
          {book.coverImageUrl ? (
            <img
              src={book.coverImageUrl}
              alt={`Cover of ${book.title}`}
              className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
            />
          ) : (
            <span className="px-4 text-center text-gray-400 dark:text-slate-300">
              Book Cover
            </span>
          )}
        </div>

        <div className="p-4 sm:p-5">
          <p className="mb-2 break-words text-sm font-medium text-blue-600 dark:text-blue-400">
            {book.category.name}
          </p>

          <h2 className="mb-2 line-clamp-2 break-words text-lg font-semibold text-gray-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400">
            {book.title}
          </h2>

          <p className="break-words text-sm text-gray-500 dark:text-slate-400">
            {authors || "Unknown author"}
          </p>
        </div>
      </Link>
    </article>
  );
}

export default CatalogBookCard;

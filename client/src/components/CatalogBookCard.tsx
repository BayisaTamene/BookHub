import { Link } from "react-router";

import type { Book } from "../types/books";
import FavoriteButton from "./FavoriteButton";

type CatalogBookCardProps = {
  book: Pick<
    Book,
    "id" | "title" | "authors" | "category" | "coverImageUrl"
  >;
};

function CatalogBookCard({ book }: CatalogBookCardProps) {
  const authors = book.authors.map((item) => item.author.name).join(", ");

  return (
    <article className="relative overflow-hidden rounded-xl border border-gray-200 bg-white transition hover:-translate-y-1 hover:shadow-lg">
      <FavoriteButton bookId={book.id} className="bg-white/90 shadow-sm" />

      <Link to={`/books/${book.id}`} className="group block">
        <div className="flex h-56 items-center justify-center overflow-hidden bg-gray-100">
          {book.coverImageUrl ? (
            <img
              src={book.coverImageUrl}
              alt={`Cover of ${book.title}`}
              className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
            />
          ) : (
            <span className="px-4 text-center text-gray-400">Book Cover</span>
          )}
        </div>

        <div className="p-5">
          <p className="mb-2 text-sm font-medium text-blue-600">
            {book.category.name}
          </p>

          <h2 className="mb-2 line-clamp-2 text-lg font-semibold text-gray-900 group-hover:text-blue-600">
            {book.title}
          </h2>

          <p className="text-sm text-gray-500">{authors || "Unknown author"}</p>
        </div>
      </Link>
    </article>
  );
}

export default CatalogBookCard;

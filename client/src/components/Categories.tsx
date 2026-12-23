import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  Code2,
  Cpu,
  FlaskConical,
  BriefcaseBusiness,
  Landmark,
  BookOpen,
} from "lucide-react";

import { getCategories } from "../lib/categories";

import type { Category } from "../types/categories";

const categoryIcons: Record<string, typeof BookOpen> = {
  programming: Code2,
  "computer science": Code2,
  technology: Cpu,
  science: FlaskConical,
  business: BriefcaseBusiness,
  history: Landmark,
  literature: BookOpen,
};

function Categories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchCategories() {
      try {
        setIsLoading(true);
        setError("");

        const response = await getCategories();

        if (active) {
          setCategories(response.data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load categories.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    fetchCategories();

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="bg-slate-50 px-4 py-12 dark:bg-slate-950 sm:px-6 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-7xl">
        {/* Section heading */}
        <div className="mb-10 text-center">
          <span className="text-sm font-semibold uppercase tracking-wider text-blue-600">
            Explore your interests
          </span>

          <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">
            Browse by Category
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-slate-600 dark:text-slate-300">
            Find books across different subjects and discover knowledge that
            matches your interests.
          </p>
        </div>

        {/* Loading, error, empty and categories states */}
        {isLoading ? (
          <p className="py-12 text-center text-gray-500 dark:text-slate-400">
            Loading categories...
          </p>
        ) : error ? (
          <p className="py-12 text-center text-red-600 dark:text-red-400">
            {error}
          </p>
        ) : categories.length === 0 ? (
          <p className="py-12 text-center text-gray-500 dark:text-slate-400">
            No categories are available yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => {
              const Icon =
                categoryIcons[category.name.toLowerCase()] ?? BookOpen;

              return (
                <Link
                  key={category.id}
                  to={`/explore?category=${encodeURIComponent(category.slug)}`}
                  className="group rounded-xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:hover:border-blue-500"
                >
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white dark:bg-blue-950 dark:text-blue-400">
                    <Icon size={26} strokeWidth={1.8} />
                  </div>

                  <h3 className="break-words text-lg font-bold text-slate-900 dark:text-slate-100">
                    {category.name}
                  </h3>

                  <p className="mt-2 break-words text-sm leading-6 text-slate-500 dark:text-slate-400">
                    {category.description || "Explore books in this subject."}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default Categories;

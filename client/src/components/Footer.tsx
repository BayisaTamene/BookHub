import { Link } from "react-router";

export default function Footer() {
  return (
    <footer className="bg-slate-100 px-4 py-10 text-slate-700 sm:px-6 sm:py-12 dark:bg-slate-900 dark:text-slate-300">
      {" "}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
        {/* Brand */}
        <div>
          <h2 className="mb-4 text-2xl font-bold text-slate-900 dark:text-white">
            BookHub
          </h2>
          <p className="max-w-xs text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {" "}
            Your destination for discovering, exploring, and enjoying great
            books.
          </p>
        </div>

        {/* Quick Links */}
        <div>
          <h3 className="mb-4 font-semibold text-slate-900 dark:text-white">
            Quick Links
          </h3>
          <ul className="space-y-3 text-sm">
            <li>
              <Link
                to="/"
                className="transition hover:text-slate-900 dark:hover:text-white"
              >
                {" "}
                Home
              </Link>
            </li>
            <li>
              <Link
                to="/explore"
                className="transition hover:text-slate-900 dark:hover:text-white"
              >
                {" "}
                Books
              </Link>
            </li>
            <li>
              <Link
                to="/explore"
                className="transition hover:text-slate-900 dark:hover:text-white"
              >
                {" "}
                Categories
              </Link>
            </li>
          </ul>
        </div>

        {/* Support */}
        <div>
          <h3 className="mb-4 font-semibold text-slate-900 dark:text-white">
            Support
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Have questions or suggestions? We'd love to hear from you.
          </p>
        </div>

        {/* Contact */}
        <div>
          <h3 className="mb-4 font-semibold text-slate-900 dark:text-white">
            Get in Touch
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {" "}
            Explore BookHub and discover your next favorite book.
          </p>
        </div>
      </div>
      {/* Copyright */}
      <div className="mx-auto mt-12 max-w-7xl border-t border-slate-300 pt-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
        {" "}
        © {new Date().getFullYear()} BookHub. All rights reserved.
      </div>
    </footer>
  );
}

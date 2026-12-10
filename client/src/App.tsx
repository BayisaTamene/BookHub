import { Routes, Route } from "react-router";
import { lazy, Suspense } from "react";
import HomePage from "./pages/HomePage";
import ExplorePage from "./pages/ExplorePage";
import NotFoundPage from "./pages/NotFoundPage";
import PublicLayout from "./layouts/PublicLayout";
import BookDetailsPage from "./pages/BookDetails";
import RegisterPage from "./pages/RegistrationPage";
import LoginPage from "./pages/LoginPage";
import ProfilePage from "./pages/ProfilePage";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import AdminUploadBookPage from "./pages/AdminUploadBookPage";
import AdminBooksPage from "./pages/AdminBooksPage";
import FavoritesPage from "./pages/FavoritesPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";

const PdfReaderPage = lazy(() => import("./pages/PdfReaderPage"));
const EpubReaderPage = lazy(() => import("./pages/EpubReaderPage"));

function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/books/:id" element={<BookDetailsPage />} />
        <Route
          path="/books/:id/read"
          element={
            <Suspense fallback={<div>Loading reader...</div>}>
              <PdfReaderPage />
            </Suspense>
          }
        />
        <Route
          path="/books/:id/read/epub"
          element={
            <Suspense fallback={<div>Loading reader...</div>}>
              <EpubReaderPage />
            </Suspense>
          }
        />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AdminRoute />}>
            <Route
              path="/admin/books/upload"
              element={<AdminUploadBookPage />}
            />
            <Route path="/admin/books" element={<AdminBooksPage />} />
          </Route>

          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;

import { api } from "./api";
import type { ApiMessageSuccess, ApiSuccess } from "../types/api";
import type {
  AdminBooksData,
  BookDetails,
  BooksData,
} from "../types/books";

interface GetBooksParams {
  page?: number;
  limit?: number;
  category?: string;
  search?: string;
}

export async function getBooks(
  params: GetBooksParams = {},
): Promise<ApiSuccess<BooksData>> {
  const query = new URLSearchParams();

  if (params.page !== undefined) {
    query.set("page", String(params.page));
  }

  if (params.limit !== undefined) {
    query.set("limit", String(params.limit));
  }

  if (params.category) {
    query.set("category", params.category);
  }

  if (params.search) {
    query.set("search", params.search);
  }

  const queryString = query.toString();

  return api.get<ApiSuccess<BooksData>>(
    `/books${queryString ? `?${queryString}` : ""}`,
  );
}

export async function getBookById(
  id: string,
): Promise<ApiSuccess<{ book: BookDetails }>> {
  return api.get<ApiSuccess<{ book: BookDetails }>>(`/books/${id}`);
}

export async function uploadBook(
  formData: FormData,
): Promise<ApiSuccess<{ book: BookDetails }>> {
  return api.postFormData<ApiSuccess<{ book: BookDetails }>>(
    "/books",
    formData,
  );
}

export async function getAdminBooks(
  params: GetBooksParams = {},
): Promise<ApiSuccess<AdminBooksData>> {
  const query = new URLSearchParams();

  if (params.page !== undefined) {
    query.set("page", String(params.page));
  }

  if (params.limit !== undefined) {
    query.set("limit", String(params.limit));
  }

  if (params.category) {
    query.set("category", params.category);
  }

  if (params.search) {
    query.set("search", params.search);
  }

  const queryString = query.toString();

  return api.get<ApiSuccess<AdminBooksData>>(
    `/books/admin${queryString ? `?${queryString}` : ""}`,
  );
}

export async function publishBook(id: string): Promise<ApiMessageSuccess> {
  return api.patch<ApiMessageSuccess>(`/books/${id}/publish`, {});
}

export async function unpublishBook(id: string): Promise<ApiMessageSuccess> {
  return api.patch<ApiMessageSuccess>(`/books/${id}/unpublish`, {});
}

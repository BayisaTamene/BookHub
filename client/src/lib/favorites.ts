import { api } from "./api";
import type { ApiMessageSuccess, ApiSuccess } from "../types/api";
import type { FavoritesData } from "../types/favorites";

// Retrieve the authenticated user's favorites.
export async function getFavorites(): Promise<ApiSuccess<FavoritesData>> {
  return api.get<ApiSuccess<FavoritesData>>("/favorites");
}

// Add a book to the authenticated user's favorites.
export async function addFavorite(id: string): Promise<ApiMessageSuccess> {
  return api.post<ApiMessageSuccess>(`/favorites/${id}`, {});
}

// Remove a book from the authenticated user's favorites.
export async function removeFavorite(id: string): Promise<ApiMessageSuccess> {
  return api.delete<ApiMessageSuccess>(`/favorites/${id}`);
}

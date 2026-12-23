import { api } from "./api";
import type { ApiSuccess } from "../types/api";
import type { Author } from "../types/authors";

export interface AuthorInput {
  name: string;
  biography?: string;
}

export async function getAuthors(): Promise<ApiSuccess<Author[]>> {
  return api.get<ApiSuccess<Author[]>>("/authors");
}

export async function createAuthor(
  input: AuthorInput,
): Promise<ApiSuccess<Author>> {
  return api.post<ApiSuccess<Author>>("/authors", input);
}

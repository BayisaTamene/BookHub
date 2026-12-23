import assert from "node:assert/strict";
import { test } from "node:test";

import { bookUpdateSchema } from "./books.query.schema.js";

const categoryId = "ac9fad92-0fcb-4784-a30f-e8ece508484e";
const authorId = "bc9fad92-0fcb-4784-a30f-e8ece508484e";

test("book update accepts a valid partial title update", () => {
  const result = bookUpdateSchema.safeParse({
    title: "  Updated Book Title  ",
  });

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.data.title, "Updated Book Title");
  }
});

test("book update rejects an empty object", () => {
  assert.equal(bookUpdateSchema.safeParse({}).success, false);
});

test("book update converts blank descriptions and ISBNs to null", () => {
  const result = bookUpdateSchema.safeParse({
    description: "   ",
    isbn: "",
  });

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.data.description, null);
    assert.equal(result.data.isbn, null);
  }
});

test("book update preserves omitted fields", () => {
  const result = bookUpdateSchema.safeParse({
    title: "Updated Title",
  });

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal("description" in result.data, false);
    assert.equal("isbn" in result.data, false);
    assert.equal("authorIds" in result.data, false);
  }
});

test("book update accepts an empty author list to remove all authors", () => {
  const result = bookUpdateSchema.safeParse({
    authorIds: [],
  });

  assert.equal(result.success, true);

  if (result.success) {
    assert.deepEqual(result.data.authorIds, []);
  }
});

test("book update accepts valid category and author UUIDs", () => {
  const result = bookUpdateSchema.safeParse({
    categoryId,
    authorIds: [authorId],
  });

  assert.equal(result.success, true);
});

test("book update rejects invalid category and author UUIDs", () => {
  assert.equal(
    bookUpdateSchema.safeParse({
      categoryId: "invalid-category-id",
    }).success,
    false,
  );

  assert.equal(
    bookUpdateSchema.safeParse({
      authorIds: ["invalid-author-id"],
    }).success,
    false,
  );
});

test("book update accepts a valid publication date and transforms it to Date", () => {
  const result = bookUpdateSchema.safeParse({
    originalPublishedAt: "2024-05-20",
  });

  assert.equal(result.success, true);

  if (result.success) {
    assert.ok(result.data.originalPublishedAt instanceof Date);
    assert.equal(
      result.data.originalPublishedAt.toISOString(),
      "2024-05-20T00:00:00.000Z",
    );
  }
});

test("book update accepts null to clear the original publication date", () => {
  const result = bookUpdateSchema.safeParse({
    originalPublishedAt: null,
  });

  assert.equal(result.success, true);

  if (result.success) {
    assert.equal(result.data.originalPublishedAt, null);
  }
});

test("book update rejects an invalid publication date", () => {
  assert.equal(
    bookUpdateSchema.safeParse({
      originalPublishedAt: "not-a-date",
    }).success,
    false,
  );
});

test("book update rejects an empty title", () => {
  assert.equal(
    bookUpdateSchema.safeParse({
      title: "   ",
    }).success,
    false,
  );
});

test("book update rejects unexpected fields", () => {
  assert.equal(
    bookUpdateSchema.safeParse({
      title: "Updated Title",
      status: "PUBLISHED",
    }).success,
    false,
  );
});

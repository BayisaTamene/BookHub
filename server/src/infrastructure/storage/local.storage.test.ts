import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { Readable } from "node:stream";

import { LocalStorage } from "./local.storage.js";

// Creates an isolated storage environment for each test.
async function createTestStorage() {
  const root = await mkdtemp(path.join(os.tmpdir(), "bookhub-storage-"));

  for (const directory of ["books", "covers", "quarantine"]) {
    await mkdir(path.join(root, directory));
  }

  return {
    root,
    storage: new LocalStorage(root),

    // Removes the temporary files after the test.
    cleanup: () => rm(root, { recursive: true, force: true }),
  };
}

// Reads a storage stream into a string for assertions.
async function readContent(storage: LocalStorage, key: string) {
  const stream = await storage.read(key);
  const chunks: Buffer[] = [];

  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk));
  }

  return Buffer.concat(chunks).toString("utf8");
}

// Saves a string using the storage interface.
async function saveContent(storage: LocalStorage, key: string, content: string) {
  await storage.save(
    Readable.from([content]),
    key,
    { contentType: "text/plain" },
  );
}

// Verifies that a file can be saved and read.
test("save and read a file", async () => {
  const { storage, cleanup } = await createTestStorage();

  try {
    await saveContent(storage, "books/test-file.txt", "BookHub test content");

    assert.equal(
      await readContent(storage, "books/test-file.txt"),
      "BookHub test content",
    );
  } finally {
    await cleanup();
  }
});

// Verifies that save does not overwrite an existing file.
test("save refuses to overwrite an existing file", async () => {
  const { storage, cleanup } = await createTestStorage();

  try {
    await saveContent(storage, "books/existing.txt", "Original content");

    await assert.rejects(
      saveContent(storage, "books/existing.txt", "Replacement content"),
    );

    assert.equal(
      await readContent(storage, "books/existing.txt"),
      "Original content",
    );
  } finally {
    await cleanup();
  }
});

// Verifies cleanup after a stream fails during save.
test("save removes a partial file after a stream failure", async () => {
  const { storage, cleanup } = await createTestStorage();

  try {
    const failingStream = Readable.from(
      (async function* () {
        yield "Partial content";
        throw new Error("Simulated stream failure");
      })(),
    );

    await assert.rejects(
      storage.save(
        failingStream,
        "books/failed-upload.txt",
        { contentType: "text/plain" },
      ),
      /Simulated stream failure/,
    );

    assert.equal(await storage.exists("books/failed-upload.txt"), false);
  } finally {
    await cleanup();
  }
});

// Verifies that a file can be moved between storage folders.
test("move transfers a file to the destination", async () => {
  const { storage, cleanup } = await createTestStorage();

  try {
    await saveContent(storage, "quarantine/move-test.txt", "Move content");

    await storage.move(
      "quarantine/move-test.txt",
      "books/move-test.txt",
    );

    assert.equal(await storage.exists("quarantine/move-test.txt"), false);
    assert.equal(await storage.exists("books/move-test.txt"), true);
    assert.equal(
      await readContent(storage, "books/move-test.txt"),
      "Move content",
    );
  } finally {
    await cleanup();
  }
});

// Verifies that move refuses to replace an existing destination.
test("move refuses to overwrite an existing destination", async () => {
  const { storage, cleanup } = await createTestStorage();

  try {
    await saveContent(storage, "quarantine/source.txt", "Source content");
    await saveContent(storage, "books/destination.txt", "Existing content");

    await assert.rejects(
      storage.move(
        "quarantine/source.txt",
        "books/destination.txt",
      ),
    );

    assert.equal(await storage.exists("quarantine/source.txt"), true);
    assert.equal(
      await readContent(storage, "books/destination.txt"),
      "Existing content",
    );
  } finally {
    await cleanup();
  }
});

// Verifies that deleting a stored file succeeds.
test("delete removes a stored file", async () => {
  const { storage, cleanup } = await createTestStorage();

  try {
    await saveContent(storage, "books/delete-test.txt", "Delete content");

    assert.equal(await storage.exists("books/delete-test.txt"), true);

    await storage.delete("books/delete-test.txt");

    assert.equal(await storage.exists("books/delete-test.txt"), false);
  } finally {
    await cleanup();
  }
});

// Verifies that deleting a missing file is idempotent.
test("delete succeeds when the file is already missing", async () => {
  const { storage, cleanup } = await createTestStorage();

  try {
    await assert.doesNotReject(
      storage.delete("books/missing-file.txt"),
    );
  } finally {
    await cleanup();
  }
});

// Verifies that exists returns false for a missing file.
test("exists returns false for a missing file", async () => {
  const { storage, cleanup } = await createTestStorage();

  try {
    assert.equal(await storage.exists("books/missing-file.txt"), false);
  } finally {
    await cleanup();
  }
});

// Verifies that storage rejects invalid keys.
test("storage rejects invalid keys", async () => {
  const { storage, cleanup } = await createTestStorage();

  try {
    await assert.rejects(
      storage.exists("../outside.txt"),
      /Invalid storage key/,
    );

    await assert.rejects(
      storage.exists("invalid/outside.txt"),
      /Invalid storage key/,
    );
  } finally {
    await cleanup();
  }
});

// Verifies that a symbolic link is not treated as a regular stored file.
test("exists rejects a symbolic link as a regular file", async (t) => {
  const { root, storage, cleanup } = await createTestStorage();

  try {
    const targetPath = path.join(root, "outside-target.txt");
    const linkPath = path.join(root, "books", "linked-file.txt");

    const { writeFile } = await import("node:fs/promises");
    const { symlink } = await import("node:fs/promises");

    await writeFile(targetPath, "Outside content");

    try {
      await symlink(targetPath, linkPath, "file");
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;

      if (["EPERM", "EACCES", "ENOTSUP"].includes(code ?? "")) {
        t.skip("The operating system does not permit creating file symlinks.");
        return;
      }

      throw error;
    }

    assert.equal(await storage.exists("books/linked-file.txt"), false);
  } finally {
    await cleanup();
  }
});

// Verifies that read and move reject a symbolic-link source.
test("read and move reject a symbolic-link file", async (t) => {
  const { root, storage, cleanup } = await createTestStorage();

  try {
    const targetPath = path.join(root, "outside-target.txt");
    const linkPath = path.join(root, "quarantine", "linked-file.txt");

    const { writeFile, symlink } = await import("node:fs/promises");

    await writeFile(targetPath, "Outside content");

    try {
      await symlink(targetPath, linkPath, "file");
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;

      if (["EPERM", "EACCES", "ENOTSUP"].includes(code ?? "")) {
        t.skip("The operating system does not permit creating file symlinks.");
        return;
      }

      throw error;
    }

    await assert.rejects(
      storage.read("quarantine/linked-file.txt"),
      /valid regular file/,
    );

    await assert.rejects(
      storage.move(
        "quarantine/linked-file.txt",
        "books/moved-file.txt",
      ),
      /valid regular file/,
    );

    assert.equal(await storage.exists("books/moved-file.txt"), false);
  } finally {
    await cleanup();
  }
});

// Verifies that a symbolic-link storage directory is rejected.
test("storage rejects a symbolic-link directory", async (t) => {
  const { root, cleanup } = await createTestStorage();

  try {
    const outsideDirectory = path.join(root, "outside-directory");
    const booksDirectory = path.join(root, "books");

    const { rename, symlink } = await import("node:fs/promises");

    await mkdir(outsideDirectory);

    // Replace the real books directory with a symbolic link.
    await rename(booksDirectory, path.join(root, "books-original"));

    try {
      await symlink(outsideDirectory, booksDirectory, "junction");
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;

      if (["EPERM", "EACCES", "ENOTSUP"].includes(code ?? "")) {
        t.skip("The operating system does not permit creating directory symlinks.");
        return;
      }

      throw error;
    }

    const linkedStorage = new LocalStorage(root);

    await assert.rejects(
      linkedStorage.exists("books/test.txt"),
      /Invalid storage directory/,
    );
  } finally {
    await cleanup();
  }
});
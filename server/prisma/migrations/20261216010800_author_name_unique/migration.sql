-- Prevent duplicate author names regardless of capitalization or surrounding whitespace.
CREATE UNIQUE INDEX "authors_name_normalized_key"
ON "authors" (LOWER(BTRIM("name")));
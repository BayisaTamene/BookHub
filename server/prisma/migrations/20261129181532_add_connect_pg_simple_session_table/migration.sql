-- Create the PostgreSQL session table used by connect-pg-simple.

CREATE TABLE "session" (
    "sid" VARCHAR NOT NULL,
    "sess" JSON NOT NULL,
    "expire" TIMESTAMP(6) WITHOUT TIME ZONE NOT NULL,

    CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
);

CREATE INDEX "idx_session_expire"
ON "session"("expire");
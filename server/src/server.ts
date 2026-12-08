import app from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";
import { sessionPool, sessionStore } from "./config/session-store.js";

async function startServer(): Promise<void> {
  try {
    // Establish the database connection.
    await prisma.$connect();

    console.log("Database connection established successfully.");

    // Start the Express server only after connecting to the database.
    const server = app.listen(env.PORT, () => {
      console.log(
        `BookHub API is running in ${env.NODE_ENV} mode on port ${env.PORT}`,
      );
    });

    let isShuttingDown = false;

    async function shutdown(signal: string): Promise<void> {
      if (isShuttingDown) return;

      isShuttingDown = true;
      console.log(`${signal} received. Shutting down BookHub API...`);

      const errors: unknown[] = [];

      async function attemptCleanup(
        description: string,
        cleanup: () => Promise<unknown> | void,
      ): Promise<void> {
        try {
          await cleanup();
        } catch (error) {
          errors.push(error);
          console.error(`Failed to ${description}:`, error);
        }
      }

      // Stop accepting new requests and wait for active requests.
      await attemptCleanup(
        "close the HTTP server",
        () =>
          new Promise<void>((resolve, reject) => {
            server.close((error) => {
              if (error) reject(error);
              else resolve();
            });
          }),
      );

      // Stop the session cleanup timer.
      await attemptCleanup("close the session store", async () => {
        await sessionStore.close();
      });

      // Close the session database connection pool.
      await attemptCleanup("close the session database pool", () =>
        sessionPool.end(),
      );

      // Disconnect Prisma.
      await attemptCleanup("disconnect Prisma", () => prisma.$disconnect());

      if (errors.length > 0) {
        console.error(
          `BookHub shutdown completed with ${errors.length} cleanup error(s).`,
        );
        process.exitCode = 1;
        return;
      }

      console.log("BookHub API shut down successfully.");
    }

    // Handle normal termination and deployment shutdown signals.
    process.once("SIGINT", () => {
      void shutdown("SIGINT").catch((error) => {
        console.error("Graceful shutdown failed:", error);
        process.exitCode = 1;
      });
    });

    process.once("SIGTERM", () => {
      void shutdown("SIGTERM").catch((error) => {
        console.error("Graceful shutdown failed:", error);
        process.exitCode = 1;
      });
    });
  } catch (error) {
    console.error("Failed to start BookHub API:", error);
    process.exit(1);
  }
}

void startServer();

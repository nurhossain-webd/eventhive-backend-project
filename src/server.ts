import app from "./app";
import { env } from "./config/env";

import { initDb } from "./database/initDb";

const startServer = async () => {
  try {
    await initDb();
    app.listen(env.port, () => {
  console.log(`Server is running on port ${env.port}`);
});
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  };
}

startServer();
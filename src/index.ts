import { createServer } from "http";
import { app } from "./app";
import config from "./config";

const startServer = () => {
  const server = createServer(app);

  server.on("error", (error) => {
    console.error("Failed to start server:", error);
    process.exit(1);
  });

  server.listen(config.port, () => {
    console.log(`🌐 Server running on port ${config.port} 🔥`);
    console.log(
      `📖 API Documentation (Swagger UI): http://localhost:${config.port}/docs`,
    );
    console.log(`📄 OpenAPI JSON: http://localhost:${config.port}/docs.json`);
    console.log(`🌍 Environment: ${config.env}`);
  });
};

if (!process.env.VERCEL) {
  startServer();
}

export default app;

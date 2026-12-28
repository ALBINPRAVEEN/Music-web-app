import { defineConfig } from "vite";
import { catalogHandler } from "./server/catalog.js";
import { youtubeHandler } from "./server/youtube.js";

function catalogMiddleware(server) {
  server.middlewares.use((req, res, next) => {
    if (new URL(req.url, "http://localhost").pathname === "/api/catalog") {
      return catalogHandler(req, res);
    }
    if (new URL(req.url, "http://localhost").pathname === "/api/youtube") return youtubeHandler(req, res);
    next();
  });
}

export default defineConfig({
  plugins: [{
    name: "local-catalog-api",
    configureServer: catalogMiddleware,
    configurePreviewServer: catalogMiddleware,
  }],
});

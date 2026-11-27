import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { translationApi } from "./server/api.js";

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
  const attach = (server) => {
    server.middlewares.use(translationApi(env));
  };
  return {
    plugins: [
      react(),
      {
        name: "folio-local-api",
        configureServer: attach,
        configurePreviewServer: attach,
      },
    ],
    server: { host: "127.0.0.1", port: 5173 },
    preview: { host: "127.0.0.1", port: 4173 },
    test: { environment: "node", clearMocks: true, restoreMocks: true },
  };
});

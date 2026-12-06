import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode, isPreview }) => {
  const env = loadEnv(mode, process.cwd(), "SITE_URL");
  return {
    appType: isPreview ? "mpa" : "spa",
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    define: {
      "import.meta.env.VITE_SITE_URL": JSON.stringify(
        process.env.SITE_URL ?? env.SITE_URL ?? "",
      ),
    },
    ssr: { noExternal: ["rc-slider", "prismjs"] },
    worker: { format: "es" },
  };
});

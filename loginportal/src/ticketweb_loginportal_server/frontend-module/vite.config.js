import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import vuetify, { transformAssetUrls } from "vite-plugin-vuetify";

export default defineConfig(({ command }) => {
  if (!process.env.VUE_APP_CONFIG_DATA) {
    throw new Error("VUE_APP_CONFIG_DATA environment variable is required.");
  }
  const config_data = JSON.parse(process.env.VUE_APP_CONFIG_DATA);

  const isServe = command === "serve";
  let devel_config = null;

  if (isServe) {
    if (!process.env.VUE_APP_DEVEL_CONFIG) {
      throw new Error("VUE_APP_DEVEL_CONFIG environment variable is required in development mode.");
    }
    devel_config = JSON.parse(process.env.VUE_APP_DEVEL_CONFIG);
  }

  const serverPath = config_data.vue_app_path_root + "server/";

  return {
    base: config_data.vue_app_path_root,
    envPrefix: "VUE_APP_",
    plugins: [
      vue({
        template: { transformAssetUrls }
      }),
      vuetify({
        autoImport: true
      })
    ],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url))
      }
    },
    server: isServe
      ? {
          host: "127.0.0.1",
          port: devel_config.web_server_port,
          strictPort: true,
          proxy: {
            [serverPath]: {
              target: `http://127.0.0.1:${devel_config.api_port}`,
              rewrite: (path) =>
                path.startsWith(serverPath) ? "/" + path.slice(serverPath.length) : path
            }
          }
        }
      : undefined
  };
});
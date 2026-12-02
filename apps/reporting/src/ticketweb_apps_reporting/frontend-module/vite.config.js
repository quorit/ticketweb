import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import vuetify, { transformAssetUrls } from "vite-plugin-vuetify";

const MIME_TYPES = {
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png"
};

function serveSharedDataPlugin(mountPath, dataDir) {
  const rootDir = path.resolve(dataDir);

  return {
    name: "ticketweb-shared-data",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || (req.method !== "GET" && req.method !== "HEAD")) {
          return next();
        }

        const pathname = new URL(req.url, "http://127.0.0.1").pathname;
        if (!pathname.startsWith(mountPath)) {
          return next();
        }

        const relPath = decodeURIComponent(pathname.slice(mountPath.length));
        const filePath = path.resolve(rootDir, relPath);

        if (filePath !== rootDir && !filePath.startsWith(rootDir + path.sep)) {
          res.statusCode = 403;
          res.end("Forbidden");
          return;
        }

        fs.stat(filePath, (err, stats) => {
          if (err || !stats.isFile()) {
            return next();
          }

          const ext = path.extname(filePath).toLowerCase();
          res.setHeader("Content-Type", MIME_TYPES[ext] || "application/octet-stream");
          res.setHeader("Content-Length", stats.size);

          if (req.method === "HEAD") {
            res.end();
            return;
          }

          fs.createReadStream(filePath).pipe(res);
        });
      });
    }
  };
}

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

  const root = config_data.ticketweb_path_root;
  const authsystemPath = root + "authsystem-server/";
  const appServerPath = root + "apps/reporting/server/";
  const sharedDataPath = root + "apps/reporting/shared-data/";

  const plugins = [
    vue({
      template: { transformAssetUrls }
    }),
    vuetify({
      autoImport: true
    })
  ];

  if (isServe) {
    plugins.push(serveSharedDataPlugin(sharedDataPath, devel_config.system_data_dir));
  }

  return {
    base: root + "apps/reporting/frontend/",
    envPrefix: "VUE_APP_",
    plugins,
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
            [authsystemPath]: {
              target: devel_config.authsystem_url,
              rewrite: (p) =>
                p.startsWith(authsystemPath) ? "/" + p.slice(authsystemPath.length) : p
            },
            [appServerPath]: {
              target: `http://127.0.0.1:${devel_config.api_port}`,
              rewrite: (p) =>
                p.startsWith(appServerPath) ? "/" + p.slice(appServerPath.length) : p
            }
          }
        }
      : undefined
  };
});
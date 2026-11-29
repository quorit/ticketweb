import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, URL } from "node:url";
import { defineConfig, searchForWorkspaceRoot } from "vite";
import vue from "@vitejs/plugin-vue";
import vuetify, { transformAssetUrls } from "vite-plugin-vuetify";

const MIME_TYPES = {
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon"
};

function sharedDataStaticPlugin(mountPath, dataDir) {
  const resolvedRoot = path.resolve(dataDir);

  return {
    name: "ticketweb-shared-data-static",
    configureServer(server) {
      server.middlewares.use(mountPath, (req, res, next) => {
        if (req.method !== "GET" && req.method !== "HEAD") {
          next();
          return;
        }

        const rawUrl = (req.url || "/").split("?")[0];
        let relPath;
        try {
          relPath = decodeURIComponent(rawUrl).replace(/^\/+/, "");
        } catch {
          res.statusCode = 400;
          res.end("Bad Request");
          return;
        }

        const filePath = path.resolve(resolvedRoot, relPath);
        if (
          filePath !== resolvedRoot &&
          !filePath.startsWith(resolvedRoot + path.sep)
        ) {
          res.statusCode = 403;
          res.end("Forbidden");
          return;
        }

        fs.stat(filePath, (err, stats) => {
          if (err || !stats.isFile()) {
            next();
            return;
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

function getLinkedPackageDirs(pkgNames) {
  const dirs = [];
  for (const name of pkgNames) {
    const pkgPath = path.resolve(process.cwd(), "node_modules", name);
    try {
      dirs.push(fs.realpathSync(pkgPath));
    } catch {
      // Package not linked/installed yet
    }
  }
  return dirs;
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
  const apiServerPath = root + "apps/ithelp/server/";
  const sharedDataPath = root + "apps/ithelp/shared-data/";

  const plugins = [
    vue({
      template: { transformAssetUrls }
    }),
    vuetify({
      autoImport: true
    })
  ];

  if (isServe) {
    plugins.push(sharedDataStaticPlugin(sharedDataPath, devel_config.system_data_dir));
  }

  return {
    base: root + "apps/ithelp/frontend/",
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
          fs: {
            allow: [
              searchForWorkspaceRoot(process.cwd()),
              ...getLinkedPackageDirs(["authsystem_network", "rt_network"])
            ]
          },
          proxy: {
            [authsystemPath]: {
              target: devel_config.authsystem_url,
              rewrite: (p) =>
                p.startsWith(authsystemPath) ? "/" + p.slice(authsystemPath.length) : p
            },
            [apiServerPath]: {
              target: `http://127.0.0.1:${devel_config.api_port}`,
              rewrite: (p) =>
                p.startsWith(apiServerPath) ? "/" + p.slice(apiServerPath.length) : p
            }
          }
        }
      : undefined
  };
});
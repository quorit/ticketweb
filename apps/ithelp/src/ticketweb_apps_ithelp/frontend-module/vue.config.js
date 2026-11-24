const express = require("express");

const config_data = JSON.parse(process.env.VUE_APP_CONFIG_DATA);

const isDev = process.env.NODE_ENV === "development";
let devel_config = null;

if (isDev) {
  if (!process.env.VUE_APP_DEVEL_CONFIG) {
    throw new Error("VUE_APP_DEVEL_CONFIG environment variable is required in development mode.");
  }
  devel_config = JSON.parse(process.env.VUE_APP_DEVEL_CONFIG);
}

module.exports = {
  parallel: false,

  transpileDependencies: [
    "vuetify"
  ],

  publicPath: config_data.ticketweb_path_root + "apps/ithelp/frontend/",

  devServer: isDev
    ? {
        port: devel_config.web_server_port,
        proxy: {
          ["^" + config_data.ticketweb_path_root + "authsystem-server/"]: {
            target: devel_config.authsystem_url,
            pathRewrite: {
              ["^" + config_data.ticketweb_path_root + "authsystem-server/"]: "/"
            }
          },

          ["^" + config_data.ticketweb_path_root + "apps/ithelp/server/"]: {
            target: `http://127.0.0.1:${devel_config.api_port}/`,
            pathRewrite: {
              ["^" + config_data.ticketweb_path_root + "apps/ithelp/server/"]: "/"
            }
          }
        },
        setupMiddlewares: (middlewares, devServer) => {
          if (!devServer) {
            throw new Error("webpack-dev-server is not defined");
          }

          const sharedDataPath = config_data.ticketweb_path_root + "apps/ithelp/shared-data/";
          devServer.app.use(sharedDataPath, express.static(devel_config.system_data_dir));

          return middlewares;
        }
      }
    : {}
};
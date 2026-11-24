// vue.config.cjs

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
  transpileDependencies: [
    "vuetify"
  ],

  publicPath: config_data.vue_app_path_root,

  devServer: isDev
    ? {
        port: devel_config.web_server_port,
        proxy: {
          ["^" + config_data.vue_app_path_root + "server/"]: {
            target: `http://127.0.0.1:${devel_config.api_port}/`,
            pathRewrite: {
              ["^" + config_data.vue_app_path_root + "server/"]: "/"
            }
          }
        }
      }
    : {}
};
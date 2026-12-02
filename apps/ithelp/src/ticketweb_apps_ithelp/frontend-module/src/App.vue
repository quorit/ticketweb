<template>
  <v-app>
    <v-app-bar :color="banner_color" theme="dark">
      <span class="ms-4 mr-2">
        OUR/UAR Service Ticket Request Forms {{ mode_text }}
      </span>
      <v-spacer />
      <v-menu
        v-if="route.name !== 'login' && route.name !== 'error_page' && store.user_data"
      >
        <template #activator="{ props }">
          <v-btn color="primary" variant="elevated" class="me-2" v-bind="props">
            logged in as {{ store.user_data.net_id }}
          </v-btn>
        </template>
        <v-btn theme="light" color="white" class="ma-2" @click="logout">
          logout
        </v-btn>
      </v-menu>
    </v-app-bar>

    <v-main>
      <router-view />
    </v-main>
  </v-app>
</template>

<script setup>
import { useRoute, useRouter } from "vue-router";
import * as authsystem_network from "authsystem_network";
import { get_error_params } from "./js_extra/web_project_error.js";
import { useAppStore } from "./store";

const config_data = JSON.parse(import.meta.env.VUE_APP_CONFIG_DATA);
const authsystem_path = config_data.ticketweb_path_root + "authsystem-server/";
const banner_color = config_data.banner.color;
const mode_text = config_data.banner.mode_text;

const route = useRoute();
const router = useRouter();
const store = useAppStore();

async function loadInitData() {
  try {
    await store.fetch_init_data();
  } catch (e) {
    router.push({
      name: "error_page",
      params: get_error_params(e)
    });
  }
}

loadInitData();

async function logout() {
  try {
    await authsystem_network.delete_session(authsystem_path, "ithelp");
  } catch (e) {
    router.push({
      name: "error_page",
      params: get_error_params(e)
    });
    return;
  }

  router.go(0);
}
</script>
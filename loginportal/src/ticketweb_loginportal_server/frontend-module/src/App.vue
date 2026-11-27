<template>
  <v-app>
    <v-app-bar :color="banner_color" theme="dark">
      <span class="ms-4 mr-2">
        Student Information Systems Login Portal {{ mode_text }}
      </span>
      <v-spacer />
    </v-app-bar>

    <v-main>
      <router-view />
    </v-main>
  </v-app>
</template>

<script setup>
const config_data = JSON.parse(import.meta.env.VUE_APP_CONFIG_DATA);
const banner_color = config_data.banner.color;
const mode_text = config_data.banner.mode_text;
</script>
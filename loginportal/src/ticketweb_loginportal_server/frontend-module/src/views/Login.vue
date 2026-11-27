<template>
  <v-container>
    <v-row>
      <v-col cols="12">
        <v-img
          class="mx-auto"
          alt="Login Portal Logo"
          max-width="50%"
          :src="img_url"
          width="50%"
        />
      </v-col>
    </v-row>

    <v-form
      ref="form"
      v-model="form_valid"
      validate-on="submit"
      @submit.prevent="login"
    >
      <v-row>
        <v-col cols="12">
          <v-text-field
            v-model="net_id"
            maxlength="50"
            :counter="50"
            :rules="[v => !!v || 'Net ID is required']"
            label="Queen's Net ID"
            required
          />
        </v-col>
      </v-row>

      <v-row>
        <v-col cols="12">
          <v-btn
            class="ma-2"
            type="submit"
            :disabled="processing_request"
          >
            Log in
          </v-btn>
        </v-col>
      </v-row>
    </v-form>

    <v-row>
      <v-col cols="12">
        <v-alert
          v-model="login_fail"
          type="error"
          closable
          close-label="Close Alert"
        >
          <ErrorDiv v-if="login_error" :error_obj="login_error" />
        </v-alert>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { ref } from "vue";
import { FormValidationError } from "../js_extra/web_project_error.js";
import { login as loginRequest } from "../js_extra/login_network.js";
import ErrorDiv from "../components/ErrorDiv.vue";

const config_data = JSON.parse(import.meta.env.VUE_APP_CONFIG_DATA);
const server_path = config_data.vue_app_path_root + "server/";
const img_url = `${import.meta.env.BASE_URL}stargate.svg`;

const form = ref(null);
const form_valid = ref(true);
const processing_request = ref(false);
const login_fail = ref(false);
const net_id = ref("");
const login_error = ref(null);

async function login() {
  const { valid } = await form.value.validate();
  if (!valid) {
    login_fail.value = true;
    login_error.value = new FormValidationError();
    return;
  }

  processing_request.value = true;
  login_fail.value = false;

  let id_token;
  try {
    id_token = await loginRequest(net_id.value, server_path);
  } catch (e) {
    login_error.value = e;
    processing_request.value = false;
    login_fail.value = true;
    return;
  }

  processing_request.value = false;
  console.log(id_token);

  const urlParams = new URLSearchParams(window.location.search);
  const redirect_uri = urlParams.get("redirect_uri");
  const destination_params = new URLSearchParams({
    id_token: id_token
  });
  const new_url = `${redirect_uri}?${destination_params.toString()}`;
  console.log(new_url);
  window.location.replace(new_url);
}
</script>
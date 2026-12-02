<template>
  <v-container v-if="ticket_id">
    <div class="text-center">
      <v-icon size="x-large" color="green">
        mdi-check-bold
      </v-icon>
    </div>
    <v-row>
      <v-col cols="12">
        Ticket #{{ ticket_id }} has been created. An accompanying email should be sent to the email address you supplied.
      </v-col>
    </v-row>
  </v-container>

  <v-container v-else>
    <v-dialog v-model="show_submit_confirm" max-width="500">
      <v-card>
        <v-card-title>
          Warning!
        </v-card-title>
        <v-card-text>
          <div>
            If you reset the form all of your work will be lost. Proceed anyway?
          </div>
        </v-card-text>

        <v-card-actions>
          <v-btn @click="show_submit_confirm = false">Cancel</v-btn>
          <v-btn @click="reset_all">Proceed</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-row>
      <v-col cols="12">
        <h1>{{ heading }}</h1>
      </v-col>
    </v-row>

    <v-form ref="form" v-model="form_valid">
      <slot />

      <v-row>
        <v-col cols="12">
          <v-btn
            class="ma-2"
            :disabled="processing_request"
            @click="submit_ticket"
          >
            {{ submit_button_label }}
          </v-btn>
          <v-btn
            class="ma-2"
            :disabled="processing_request"
            @click="show_submit_confirm = true"
          >
            Reset this form
          </v-btn>
        </v-col>
      </v-row>
    </v-form>

    <v-row>
      <v-col cols="12">
        <v-alert
          v-model="submit_fail"
          type="error"
          closable
          close-label="Close Alert"
        >
          <ErrorDiv v-if="submit_error" :error_obj="submit_error" />
        </v-alert>
      </v-col>
    </v-row>

    <div v-if="devel_mode">
      {{ submission_display }}
    </div>
  </v-container>
</template>

<script setup>
import { computed, nextTick,ref } from "vue";
import { useRouter } from "vue-router";
import authsystem_network from "authsystem_network";
import rt_network from "rt_network";
import { FormValidationError } from "../js_extra/web_project_error.js";
import ErrorDiv from "./ErrorDiv.vue";

const config_data = JSON.parse(import.meta.env.VUE_APP_CONFIG_DATA);
const authsystem_path = config_data.ticketweb_path_root + "authsystem-server/";
const app_server_path = config_data.ticketweb_path_root + "apps/reporting/server/";

class NotDAError extends Error {
  constructor() {
    super("Campus Email included in request but user is not a designated approver.");
    this.name = "NotDAError";
  }
}

const props = defineProps({
  clearFunc: Function,
  submissionData: Object,
  heading: String,
  initData: Object,
  submit_button_label: String,
  formType: String,
  designatedApprover: {
    type: Boolean,
    default: true
  }
});

const router = useRouter();

const form = ref(null);
const form_valid = ref(true);
const processing_request = ref(false);
const submit_fail = ref(false);
const submit_error = ref(null);
const devel_mode = import.meta.env.DEV;
const ticket_id = ref(null);
const show_submit_confirm = ref(false);

const submission_display = computed(() => props.submissionData);

async function validate_form() {
  if (!props.designatedApprover) {
    throw new NotDAError();
  }
  const { valid } = await form.value.validate();
  if (!valid) {
    throw new FormValidationError();
  }
  return true;
}

async function submit_ticket() {
  processing_request.value = true;
  submit_fail.value = false;
  let response_json = null;

  try {
    const auth_response = await authsystem_network.get_app_token(authsystem_path, "reporting");
    await validate_form();
    response_json = await rt_network.submit_data(
      props.submissionData.json,
      props.submissionData.attachments,
      props.formType,
      auth_response.jwt_token,
      app_server_path
    );
  } catch (e) {
    if (e instanceof authsystem_network.SessionAuthenticationError) {
      router.go(0);
    } else {
      submit_error.value = e;
      processing_request.value = false;
      submit_fail.value = true;
    }
    return;
  }

  ticket_id.value = response_json.id;
  processing_request.value = false;
}

async function reset_all() {
  try {
    await authsystem_network.get_app_token(authsystem_path, "reporting");
  } catch (e) {
    if (e instanceof authsystem_network.SessionAuthenticationError) {
      router.go(0);
      return;
    }
  }
  props.clearFunc();
  submit_fail.value = false;
  show_submit_confirm.value = false;
  await nextTick();
  await nextTick();
  await form.value?.resetValidation();
}

defineExpose({
  validate_form,
  submit_ticket,
  reset_all
});
</script>
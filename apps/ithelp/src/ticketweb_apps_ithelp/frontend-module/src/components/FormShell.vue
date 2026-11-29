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

    <slot />

    <v-row>
      <v-col cols="12">
        <v-btn
          class="ma-2"
          :disabled="processing_request"
          @click="show_submit_confirm = true"
        >
          Reset this form
        </v-btn>
      </v-col>
    </v-row>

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
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import authsystem_network from "authsystem_network";
import { FormValidationError } from "../js_extra/web_project_error.js";
import ErrorDiv from "./ErrorDiv.vue";

const config_data = JSON.parse(import.meta.env.VUE_APP_CONFIG_DATA);
const authsystem_path = config_data.ticketweb_path_root + "authsystem-server/";

const props = defineProps({
  clearFunc: Function,
  validateFunc: Function,
  submissionData: Object,
  heading: String,
  submit_button_label: String,
  formType: String,
  step_num: Number,
  next_page: Function,
  prev_page: Function,
  total_steps: Number,
  ticket_id: {
    type: Number,
    default: null
  }
});

const router = useRouter();

const processing_request = ref(false);
const submit_fail = ref(false);
const submit_error = ref(null);
const devel_mode = import.meta.env.DEV;
const show_submit_confirm = ref(false);

const submission_display = computed(() => props.submissionData);

async function validate_form(page_num) {
  const result = await props.validateFunc(page_num)();
  const valid = typeof result === "object" && result !== null ? result.valid : result;
  if (!valid) {
    throw new FormValidationError();
  }
  return true;
}

async function next_page_plus() {
  submit_fail.value = false;
  try {
    await validate_form(props.step_num);
    props.next_page();
  } catch (e) {
    submit_error.value = e;
    processing_request.value = false;
    submit_fail.value = true;
  }
}

async function reset_all() {
  try {
    await authsystem_network.get_app_token(authsystem_path, "ithelp");
  } catch (e) {
    if (e instanceof authsystem_network.SessionAuthenticationError) {
      router.go(0);
      return;
    }
  }
  props.clearFunc();
  submit_fail.value = false;
  show_submit_confirm.value = false;
  if (typeof window !== "undefined") {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "smooth"
    });
  }
}

defineExpose({
  validate_form,
  next_page_plus,
  reset_all
});
</script>
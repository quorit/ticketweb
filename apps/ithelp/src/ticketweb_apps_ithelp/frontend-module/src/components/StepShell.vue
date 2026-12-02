<template>
  <v-stepper-vertical-item
    :value="Number(step_num)"
    :title="title"
    :complete="complete"
    color="primary"
    hide-actions
    eager
  >
    <v-container>
      <v-form v-if="!submission_step" ref="form" v-model="form_valid">
        <slot />
      </v-form>
      <slot v-else />

      <v-row>
        <v-col cols="12">
          <v-btn
            v-if="Number(step_num) > 1"
            class="ma-2"
            :disabled="processing_request"
            @click="prev_page"
          >
            PREVIOUS PAGE
          </v-btn>

          <v-btn
            v-if="submission_step"
            ref="submitnext"
            class="ma-2"
            :disabled="processing_request"
            @click="submit_ticket"
          >
            {{ submit_button_label }}
          </v-btn>
          <v-btn
            v-else
            ref="submitnext"
            class="ma-2"
            @click="next_page_plus"
          >
            NEXT PAGE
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
    </v-container>
  </v-stepper-vertical-item>
</template>

<script setup>
import { nextTick, ref } from "vue";
import { useRouter } from "vue-router";
import authsystem_network from "authsystem_network";
import rt_network from "rt_network";
import { FormValidationError } from "../js_extra/web_project_error.js";
import ErrorDiv from "./ErrorDiv.vue";

const config_data = JSON.parse(import.meta.env.VUE_APP_CONFIG_DATA);
const authsystem_path = config_data.ticketweb_path_root + "authsystem-server/";
const app_server_path = config_data.ticketweb_path_root + "apps/ithelp/server/";

const props = defineProps({
  step_num: [Number, String],
  title: String,
  complete: {
    type: Boolean,
    default: false
  },
  next_page: Function,
  prev_page: Function,
  submit_button_label: String,
  submission_data: Object,
  submission_step: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(["ticket_id_set"]);
const router = useRouter();

const form = ref(null);
const submitnext = ref(null);
const form_valid = ref(true);
const processing_request = ref(false);
const submit_fail = ref(false);
const submit_error = ref(null);
const ticket_id = ref(null);

async function validate_form() {
  const { valid } = await form.value.validate();
  if (!valid) {
    throw new FormValidationError();
  }
  return true;
}

async function next_page_plus() {
  submit_fail.value = false;
  await new Promise((r) => setTimeout(r, 1));

  const { valid } = await form.value.validate();
  if (valid) {
    props.next_page();
  } else {
    submit_error.value = new FormValidationError();
    processing_request.value = false;
    submit_fail.value = true;
  }
}

async function submit_ticket() {
  processing_request.value = true;
  submit_fail.value = false;
  let response_json = null;

  try {
    const auth_response = await authsystem_network.get_app_token(authsystem_path, "ithelp");
    response_json = await rt_network.submit_data(
      props.submission_data.json,
      props.submission_data.attachments,
      "onboarding",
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
  emit("ticket_id_set", ticket_id.value);
}

async function reset_step() {
  submit_fail.value = false;
  if (!props.submission_step) {
    await nextTick();
    await nextTick();
    await form.value?.resetValidation();
  } else {
    ticket_id.value = null;
  }
}

defineExpose({
  validate_form,
  next_page_plus,
  submit_ticket,
  reset_step
});
</script>
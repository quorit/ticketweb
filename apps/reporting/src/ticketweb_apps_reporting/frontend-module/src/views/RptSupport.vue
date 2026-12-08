<template>
  <FormShell
    v-if="init_data"
    :clear-func="clear_func"
    heading="Data and Data support request"
    :submission-data="submission_data"
    submit_button_label="SUBMIT YOUR SUPPORT REQUEST"
    form-type="rptsupport"
  >
    <v-row>
      <v-col cols="6">
        <v-text-field
          :model-value="requestor_name"
          maxlength="50"
          disabled
          label="Requestor name"
        />
        <v-text-field
          :model-value="requestor_email"
          maxlength="50"
          disabled
          label="Requestor email"
        />
        <br />
        <ReportChoice
          v-model="form.source_choice"
          :data_support_choices="init_data.data_support_choices"
        />
      </v-col>

      <v-col cols="6">
        <v-text-field
          v-model="form.requestor_dept"
          maxlength="50"
          :counter="50"
          label="Requestor dept"
        />
        <v-text-field
          v-model="form.requestor_position"
          :counter="100"
          maxlength="100"
          label="Position"
        />
        <DateMenu
          v-model="form.due_date"
          :rules="rules.due_date"
        />
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="12">
        <p>
          Please indicate how we can support you with the above-mentioned report?
          <br />
          <span class="text-caption">(e.g. I don't know what X means; should X plus Y equal Z)</span>
        </p>
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="1" />
      <v-col cols="11">
        <v-textarea
          v-model="form.support_request_descr"
          variant="outlined"
          rows="3"
          maxlength="500"
          :counter="500"
          :rules="rules.support_request_descr"
          required
        />
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="12">
        <p>
          Enter any needed attachments
          <br />
          <span class="text-caption">(Drag and drop is not available)</span>
        </p>
        <RptFileInput v-model="form.files" />
      </v-col>
    </v-row>
  </FormShell>
</template>

<script setup>
import { computed, reactive } from "vue";
import { useAppStore } from "../store";
import DateMenu from "../components/DateMenu.vue";
import FormShell from "../components/FormShell.vue";
import ReportChoice from "../components/ReportChoice.vue";
import RptFileInput from "../components/FileInput.vue";
import {
  buildRptSupportSubmission,
  createInitialRptSupportState,
  createRptSupportRules
} from "../js_extra/rpt_support_form.js";

const store = useAppStore();

const init_data = computed(() => store.init_data);
const requestor_name = computed(() => store.user_data?.real_name ?? "");
const requestor_email = computed(() => store.user_data?.email ?? "");

const form = reactive(createInitialRptSupportState());
const rules = createRptSupportRules(() => init_data.value?.holidays || []);
const submission_data = computed(() => buildRptSupportSubmission(form));

function clear_func() {
  Object.assign(form, createInitialRptSupportState());
}
</script>
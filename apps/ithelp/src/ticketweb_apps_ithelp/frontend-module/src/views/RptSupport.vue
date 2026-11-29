<template>
  <FormShell
    :clear-func="clear_func"
    heading="Data support request"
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
          required
        />
        <br />
        <ReportChoice
          v-model="source_choice"
          :data_support_choices="init_data?.data_support_choices || {}"
        />
      </v-col>

      <v-col cols="6">
        <v-text-field
          v-model="requestor_dept"
          maxlength="50"
          :counter="50"
          :rules="requestorDeptRules"
          label="Requestor dept"
        />
        <v-text-field
          v-model="requestor_position"
          :counter="100"
          maxlength="100"
          :rules="requestorPositionRules"
          label="Position"
          required
        />
        <DateMenu
          v-model="due_date"
          :rules="dueDateRules"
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
          v-model="support_request_descr"
          variant="outlined"
          rows="3"
          maxlength="500"
          :counter="500"
          :rules="[v => !!v || 'Problem description is required.']"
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
        <RptFileInput v-model="files" />
      </v-col>
    </v-row>
  </FormShell>
</template>

<script setup>
import { computed, ref } from "vue";
import { useAppStore } from "../store";
import DateMenu from "../components/DateMenu.vue";
import FormShell from "../components/FormShell.vue";
import ReportChoice from "../components/ReportChoice.vue";
import RptFileInput from "../components/FileInput.vue";

const store = useAppStore();

const init_data = computed(() => store.init_data);
const requestor_name = computed(() => store.user_data?.display_name ?? "");
const requestor_email = computed(() => store.user_data?.mail ?? "");

const requestor_dept = ref("");
const requestor_position = ref("");
const due_date = ref("");
const support_request_descr = ref("");
const source_choice = ref(null);
const files = ref([]);

const requestorDeptRules = [];
const requestorPositionRules = [];

const dueDateRules = [
  (v) => {
    if (!v) {
      return "Due date is required.";
    }
    const rightNow = new Date();
    const year = rightNow.getFullYear();
    const month_str = String(rightNow.getMonth() + 1).padStart(2, "0");
    const day_str = String(rightNow.getDate()).padStart(2, "0");
    const today = Date.parse(`${year}-${month_str}-${day_str}`);
    const input_date = Date.parse(v);
    if (input_date - today < 0) {
      return "Due date cannot be in the past";
    }
    return true;
  }
];

const submission_data = computed(() => {
  const content_data = {
    json: {
      due_date: due_date.value
    },
    attachments: files.value
  };
  if (requestor_dept.value) {
    content_data.json.requestor_dept = requestor_dept.value;
  }
  if (requestor_position.value) {
    content_data.json.requestor_position = requestor_position.value;
  }
  if (support_request_descr.value) {
    content_data.json.support_request_descr = support_request_descr.value;
  }
  if (source_choice.value) {
    content_data.json.source_choice = source_choice.value;
  }
  return content_data;
});

function clear_func() {
  requestor_dept.value = "";
  requestor_position.value = "";
  support_request_descr.value = "";
  due_date.value = "";
  source_choice.value = null;
  files.value = [];
}
</script>
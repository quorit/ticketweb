<template>
  <FormShell
    v-if="init_data"
    :clear-func="clear_func"
    :heading="heading"
    :submission-data="submission_data"
    submit_button_label="SUBMIT YOUR REQUEST"
    :init-data="init_data"
    :form-type="route_type"
    :designated-approver="da_confirm || !requested_fields.includes('Applicant Email')"
  >
    <div v-if="route_type === 'admissions'" class="text-center">
      <v-dialog v-model="da_dialog" width="500">
        <v-card>
          <v-card-title class="text-h5 bg-grey-lighten-2">
            Notice to users of this form
          </v-card-title>

          <v-card-text>
            Reports requiring applicant email addresses must be submitted by a UAR Designated Approver.
          </v-card-text>

          <v-divider />

          <v-card-actions>
            <v-spacer />
            <v-btn color="primary" variant="text" @click="da_dialog = false">
              I understand
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>
    </div>

    <v-row>
      <v-col cols="6">
        <v-text-field
          :model-value="requestor_name"
          maxlength="50"
          label="Requestor name"
          disabled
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
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="6">
        <v-text-field
          :model-value="requestor_email"
          maxlength="50"
          label="Requestor email"
          disabled
        />
      </v-col>
      <v-col cols="6">
        <DateMenu
          v-model="due_date"
          :rules="dueDateRules"
        />
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="6">
        <v-text-field
          v-model="requestor_position"
          :counter="100"
          maxlength="100"
          :rules="requestorPositionRules"
          label="Position"
          required
        />
      </v-col>
      <v-col cols="6">
        <v-text-field
          v-model="subject"
          :counter="100"
          maxlength="100"
          :rules="subjectRules"
          label="Report title"
          required
        />
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="12">
        <p>
          Have you asked for this report before?
          <v-btn-toggle v-model="requested_before_selection" mandatory class="ms-2">
            <v-btn :value="0">Yes</v-btn>
            <v-btn :value="1">No</v-btn>
          </v-btn-toggle>
        </p>
      </v-col>
      <v-col cols="12">
        <p :class="requested_before ? 'text-high-emphasis' : 'text-disabled'">
          If so, provide information that would help us identify the previous report.
        </p>
      </v-col>
    </v-row>

    <v-row v-if="requested_before">
      <v-col cols="1" />
      <v-col cols="11">
        <v-textarea
          v-model="prev_report_info"
          variant="outlined"
          maxlength="500"
          :counter="500"
          :rules="requested_before_rules"
        />
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="12">
        <p>
          What is the purpose of this report?
          <br />
          <span class="text-caption">(i.e. communication, stats for planning/research, determine eligibility for a select service)</span>
        </p>
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="1" />
      <v-col cols="11">
        <v-textarea
          v-model="report_purpose"
          variant="outlined"
          maxlength="500"
          :counter="500"
          :rules="reportPurposeRules"
          required
        />
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="12">
        <TermSelect
          v-model="terms_selected"
          :term_bounds="term_bounds"
          :input_required="term_required"
          :label="term_label_extended"
        />
      </v-col>
    </v-row>

    <v-row v-if="route_type === 'admissions'">
      <v-col v-for="key in Object.keys(list_choices)" :key="key" cols="6">
        <MandatoryList
          v-model="list_choices[key]"
          :list_data="init_data.data_lists[key]"
        />
      </v-col>
    </v-row>

    <v-row v-else>
      <v-col cols="12">
        <SelectList
          v-model="list_choices.careers_student"
          hdr_extra
          :list_data="init_data.data_lists.careers_student"
        />
      </v-col>
      <v-col cols="12">
        <MultiSelectStudent
          v-model="progs_selected"
          :faculties="init_data.faculties_student"
          heading="Programs"
        />
      </v-col>
      <v-col cols="6">
        <SelectList
          v-model="list_choices.term_statuses"
          :list_data="init_data.data_lists.term_statuses"
          hdr_extra
        />
      </v-col>
      <v-col cols="6">
        <SelectList
          v-model="list_choices.acad_loads_student"
          :list_data="init_data.data_lists.acad_loads_student"
          hdr_extra
        />
        <v-alert
          v-model="acad_loads_show"
          type="info"
          closable
          close-label="Close Alert"
          class="mt-2"
        >
          Because you are requesting information on a future dated term, depending on the purpose of your request, we may suggest including
          <i>No Load</i> among your choices for this form input.
        </v-alert>
      </v-col>
      <v-col cols="6">
        <SelectList
          v-model="list_choices.student_statuses"
          :list_data="init_data.data_lists.student_statuses"
          hdr_extra
        />
      </v-col>
      <v-col cols="6">
        <SelectList
          v-model="list_choices.campuses"
          :list_data="init_data.data_lists.campuses"
          hdr_extra
        />
      </v-col>
    </v-row>

    <v-row v-if="route_type === 'admissions'">
      <v-col cols="12">
        <MultiSelect
          v-model="progs_selected"
          :faculties="init_data.faculties"
          heading="Programs"
        />
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="12">
        <p>
          Additional data requirements
          <br />
          <span class="text-caption">Use this text area to provide us with any other specifics.</span>
        </p>
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="1" />
      <v-col cols="11">
        <v-textarea
          v-model="extra_details"
          variant="outlined"
          maxlength="500"
          :counter="500"
          :rules="extraDetailsRules"
        />
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="12">
        <v-combobox
          v-model="requested_fields"
          :items="field_list"
          multiple
          chips
          closable-chips
          :rules="requestedFieldsRules"
          :value-comparator="compare_list_items"
        >
          <template #label>
            <b>Requested Fields.</b> (Fields not available in the drop-down can be added manually.)
          </template>
        </v-combobox>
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

    <v-row v-if="requested_fields.includes('Applicant Email')">
      <v-col cols="12">
        <v-alert
          v-model="da_confirm_alert"
          type="info"
          closable
          close-label="Close Alert"
        >
          Because <i>Applicant Email</i> is included among your selection of requested fields, you must confirm that you are a UAR Designated Approver before submission can proceed.
        </v-alert>
        <v-checkbox
          v-model="da_confirm"
          label="I am a UAR Designated Approver"
        />
      </v-col>
    </v-row>
  </FormShell>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { useAppStore } from "../store";
import MultiSelect from "../components/MultiSelect.vue";
import MultiSelectStudent from "../components/MultiSelectStudent.vue";
import MandatoryList from "../components/MandatoryList.vue";
import SelectList from "../components/SelectList.vue";
import DateMenu from "../components/DateMenu.vue";
import TermSelect from "../components/TermSelect.vue";
import FormShell from "../components/FormShell.vue";
import RptFileInput from "../components/FileInput.vue";
import {
  get_strm_bounds,
  get_current_term,
  is_n_busdays_hence
} from "../js_extra/utils.js";

const route = useRoute();
const store = useAppStore();

const current_term = get_current_term();
const term_bounds = get_strm_bounds(current_term);

const route_type = computed(() => String(route.params.type || ""));
const heading = computed(() => {
  const t = route_type.value;
  return t ? t.charAt(0).toUpperCase() + t.slice(1) + " data request" : "Data request";
});

const init_data = computed(() => store.init_data);
const requestor_name = computed(() => store.user_data?.real_name ?? "");
const requestor_email = computed(() => store.user_data?.email ?? "");

const term_required = computed(() => route_type.value === "admissions");
const term_label_extended = computed(() =>
  route_type.value === "admissions" ? "Admit terms" : "Terms (if applicable)"
);

function build_list_choices(type) {
  const keys =
    type === "admissions"
      ? ["careers_adm", "admit_types", "acad_loads_adm", "app_statuses"]
      : ["careers_student", "term_statuses", "acad_loads_student", "student_statuses", "campuses"];
  const choices = {};
  for (const key of keys) {
    choices[key] = [];
  }
  return choices;
}

const requestor_dept = ref("");
const requestor_position = ref("");
const due_date = ref("");
const subject = ref("");
const requested_before_selection = ref(0);
const prev_report_info = ref("");
const report_purpose = ref("");
const extra_details = ref("");
const progs_selected = ref({});
const terms_selected = ref([]);
const requested_fields = ref([]);
const acad_loads_show = ref(false);
const list_choices = ref(build_list_choices(route_type.value));
const files = ref([]);
const da_dialog = ref(true);
const da_confirm_alert = ref(false);
const da_confirm = ref(false);

const requestorDeptRules = [];
const requestorPositionRules = [];
const extraDetailsRules = [];

const requested_before_rules = [
  (v) => !!v || "Information about the previous request is required."
];
const subjectRules = [(v) => !!v || "Report title is required."];
const dueDateRules = [
  (v) => !!v || "Due date is required",
  (v) =>
    is_n_busdays_hence(v, 5, init_data.value?.holidays || []) ||
    "Due date must be at least five business days in the future"
];
const reportPurposeRules = [(v) => !!v || "Report purpose is required."];
const requestedFieldsRules = [
  (v_list) =>
    v_list && v_list.length > 0
      ? true
      : "You must request one or more data fields."
];

const requested_before = computed(() => requested_before_selection.value === 0);

const field_list = computed(() => {
  if (!init_data.value) return [];
  const field_list_codes = init_data.value.standard_fields[route_type.value] || [];
  const field_defs = init_data.value.field_defs;
  return field_list_codes.map((code) => field_defs[code]);
});

const submission_data = computed(() => {
  const content_data = {
    json: {
      subject: subject.value,
      requested_fields: requested_fields.value,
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
  if (prev_report_info.value) {
    content_data.json.prev_report_info = prev_report_info.value;
  }
  if (report_purpose.value) {
    content_data.json.report_purpose = report_purpose.value;
  }
  if (terms_selected.value.length > 0) {
    content_data.json.terms = terms_selected.value;
  }
  if (Object.keys(progs_selected.value).length > 0) {
    content_data.json.progs = progs_selected.value;
  }

  let list_choices_exist = false;
  const list_choices_local = {};
  for (const item in list_choices.value) {
    if (list_choices.value[item].length > 0) {
      list_choices_exist = true;
      list_choices_local[item] = list_choices.value[item];
    }
  }
  if (list_choices_exist) {
    content_data.json.list_choices = list_choices_local;
  }
  if (extra_details.value) {
    content_data.json.extra_details = extra_details.value;
  }

  return content_data;
});

function compare_list_items(item_a, item_b) {
  return String(item_a).toUpperCase() === String(item_b).toUpperCase();
}

function show_date_alert_maybe() {
  acad_loads_show.value = false;
  const acad_loads = list_choices.value.acad_loads_student;
  if (!Array.isArray(acad_loads) || acad_loads.includes("no_load")) {
    return;
  }
  for (const term of terms_selected.value) {
    if (term > current_term) {
      acad_loads_show.value = true;
      return;
    }
  }
}

function clear_func() {
  requestor_dept.value = "";
  requestor_position.value = "";
  subject.value = "";
  requested_before_selection.value = 0;
  prev_report_info.value = "";
  report_purpose.value = "";
  extra_details.value = "";
  for (const item in list_choices.value) {
    list_choices.value[item] = [];
  }
  progs_selected.value = {};
  terms_selected.value = [];
  due_date.value = "";
  requested_fields.value = [];
  files.value = [];
  da_confirm.value = false;
}

watch(route_type, (newType) => {
  list_choices.value = build_list_choices(newType);
  clear_func();
  da_dialog.value = newType === "admissions";
});

watch(
  requested_fields,
  (val) => {
    da_confirm_alert.value = val.includes("Applicant Email") && !da_confirm.value;
  },
  { deep: true }
);

watch(da_confirm, (val) => {
  da_confirm_alert.value = !val;
});

watch(
  terms_selected,
  () => {
    if (route_type.value === "student") {
      show_date_alert_maybe();
    }
  },
  { deep: true }
);

watch(requested_before_selection, (val) => {
  if (val === 1) {
    prev_report_info.value = "";
  }
});

watch(
  () => list_choices.value.acad_loads_student,
  () => {
    if (route_type.value === "student") {
      show_date_alert_maybe();
    }
  },
  { deep: true }
);
</script>
<template>
  <FormShell
    v-if="init_data"
    :clear-func="clear_func"
    :heading="form_config.heading"
    :submission-data="submission_data"
    submit_button_label="SUBMIT YOUR REQUEST"
    :form-type="route_type"
    :designated-approver="form.da_confirm || !needs_da_confirm"
  >
    <div v-if="form_config.showDaNotice" class="text-center">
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
          v-model="form.requestor_dept"
          maxlength="50"
          :counter="50"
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
          v-model="form.due_date"
          :rules="rules.due_date"
        />
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="6">
        <v-text-field
          v-model="form.requestor_position"
          :counter="100"
          maxlength="100"
          label="Position"
        />
      </v-col>
      <v-col cols="6">
        <v-text-field
          v-model="form.subject"
          :counter="100"
          maxlength="100"
          :rules="rules.subject"
          label="Report title"
          required
        />
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="12">
        <p>
          Have you asked for this report before?
          <v-btn-toggle
            :model-value="form.requested_before"
            mandatory
            class="ms-2"
            @update:model-value="onRequestedBeforeChange"
          >
            <v-btn :value="true">Yes</v-btn>
            <v-btn :value="false">No</v-btn>
          </v-btn-toggle>
        </p>
      </v-col>
      <v-col cols="12">
        <p :class="form.requested_before ? 'text-high-emphasis' : 'text-disabled'">
          If so, provide information that would help us identify the previous report.
        </p>
      </v-col>
    </v-row>

    <v-row v-if="form.requested_before">
      <v-col cols="1" />
      <v-col cols="11">
        <v-textarea
          v-model="form.prev_report_info"
          variant="outlined"
          maxlength="500"
          :counter="500"
          :rules="rules.prev_report_info"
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
          v-model="form.report_purpose"
          variant="outlined"
          maxlength="500"
          :counter="500"
          :rules="rules.report_purpose"
          required
        />
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="12">
        <TermSelect
          v-model="form.terms_selected"
          :term_bounds="term_bounds"
          :input_required="form_config.termRequired"
          :label="form_config.termLabel"
        />
      </v-col>
    </v-row>

    <v-row v-if="route_type === 'admissions'">
      <v-col v-for="key in Object.keys(form.list_choices)" :key="key" cols="6">
        <MandatoryList
          v-model="form.list_choices[key]"
          :list_data="init_data.data_lists[key]"
        />
      </v-col>
    </v-row>

    <v-row v-else>
      <v-col cols="12">
        <SelectList
          v-model="form.list_choices.careers_student"
          hdr_extra
          :list_data="init_data.data_lists.careers_student"
        />
      </v-col>
      <v-col cols="12">
        <MultiSelectStudent
          v-model="form.progs_selected"
          :faculties="init_data.faculties_student"
        />
      </v-col>
      <v-col cols="6">
        <SelectList
          v-model="form.list_choices.term_statuses"
          :list_data="init_data.data_lists.term_statuses"
          hdr_extra
        />
      </v-col>
      <v-col cols="6">
        <SelectList
          v-model="form.list_choices.acad_loads_student"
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
          v-model="form.list_choices.student_statuses"
          :list_data="init_data.data_lists.student_statuses"
          hdr_extra
        />
      </v-col>
      <v-col cols="6">
        <SelectList
          v-model="form.list_choices.campuses"
          :list_data="init_data.data_lists.campuses"
          hdr_extra
        />
      </v-col>
    </v-row>

    <v-row v-if="route_type === 'admissions'">
      <v-col cols="12">
        <MultiSelect
          v-model="form.progs_selected"
          :faculties="init_data.faculties"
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
          v-model="form.extra_details"
          variant="outlined"
          maxlength="500"
          :counter="500"
        />
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="12">
        <v-combobox
          v-model="form.requested_fields"
          :items="field_list"
          multiple
          chips
          closable-chips
          :rules="rules.requested_fields"
          :value-comparator="compareListItems"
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
        <RptFileInput v-model="form.files" />
      </v-col>
    </v-row>

    <v-row v-if="needs_da_confirm">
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
          v-model="form.da_confirm"
          label="I am a UAR Designated Approver"
        />
      </v-col>
    </v-row>
  </FormShell>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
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
import { get_strm_bounds, get_current_term } from "../js_extra/utils.js";
import {
  buildReportingSubmission,
  compareListItems,
  createInitialReportingState,
  createReportingRules,
  getReportingConfig,
  needsNoLoadHint,
  requiresDesignatedApprover
} from "../js_extra/reporting_form.js";

const route = useRoute();
const store = useAppStore();

const current_term = get_current_term();
const term_bounds = get_strm_bounds(current_term);

const route_type = computed(() => String(route.params.type || ""));
const form_config = computed(() => getReportingConfig(route_type.value));

const init_data = computed(() => store.init_data);
const requestor_name = computed(() => store.user_data?.real_name ?? "");
const requestor_email = computed(() => store.user_data?.email ?? "");

const form = reactive(createInitialReportingState(route_type.value));

const da_dialog = ref(form_config.value.showDaNotice);
const acad_loads_show = ref(false);
const da_confirm_alert = ref(false);

const rules = createReportingRules(() => init_data.value?.holidays || []);

const field_list = computed(() => {
  if (!init_data.value) return [];
  const codes = init_data.value.standard_fields[route_type.value] || [];
  const field_defs = init_data.value.field_defs;
  return codes.map((code) => field_defs[code]);
});

const needs_da_confirm = computed(() =>
  requiresDesignatedApprover(form.requested_fields)
);

const should_show_no_load_hint = computed(() =>
  needsNoLoadHint({
    routeType: route_type.value,
    termsSelected: form.terms_selected,
    acadLoads: form.list_choices.acad_loads_student,
    currentTerm: current_term
  })
);

const submission_data = computed(() => buildReportingSubmission(form));

function onRequestedBeforeChange(val) {
  form.requested_before = val;
  if (!val) {
    form.prev_report_info = "";
  }
}

function clear_func() {
  Object.assign(form, createInitialReportingState(route_type.value));
  acad_loads_show.value = false;
  da_confirm_alert.value = false;
}

watch(route_type, () => {
  clear_func();
  da_dialog.value = form_config.value.showDaNotice;
});

watch(should_show_no_load_hint, (needed) => {
  acad_loads_show.value = needed;
});

watch(
  [needs_da_confirm, () => form.da_confirm],
  ([required, confirmed]) => {
    da_confirm_alert.value = required && !confirmed;
  }
);
</script>
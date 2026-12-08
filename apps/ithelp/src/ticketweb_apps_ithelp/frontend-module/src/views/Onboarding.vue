<template>
  <FormShell
    v-if="store.init_data"
    :clear-func="clear_func"
    :heading="heading"
    :form-type="route_type"
    :ticket_id="ticket_id"
  >
    <v-stepper-vertical v-model="step_num" hide-actions>
      <!-- Step 1 -->
      <StepShell
        :ref="(el) => setStepRef(1, el)"
        :step_num="1"
        title="Employee HR info"
        :complete="step_num > 1"
        :next_page="next_page"
      >
        <v-row>
          <v-col cols="6">
            <v-text-field
              v-model="form.employee_name"
              maxlength="50"
              label="Employee full name"
              :counter="50"
              :rules="onboardingRules.employee_name"
            />
          </v-col>
          <v-col cols="6">
            <v-text-field
              v-model="form.employee_net_id"
              maxlength="50"
              :counter="50"
              label="Employee net id (optional)"
              :rules="onboardingRules.employee_net_id"
            />
          </v-col>
        </v-row>

        <v-row>
          <v-col cols="6">
            <v-text-field
              ref="startDateFieldRef"
              :model-value="form.start_date"
              label="Start date"
              prepend-icon="mdi-calendar"
              readonly
              clearable
              validate-on="submit"
              :rules="onboardingRules.start_date"
              @update:focused="onStartDateFocusChange"
              @click:clear.stop="clearStartDate"
            />
            <v-menu
              v-model="date_menu"
              :activator="startDateFieldRef"
              :close-on-content-click="false"
              transition="scale-transition"
              min-width="auto"
            >
              <v-date-picker
                v-model="picker_date"
                @update:model-value="onStartDateSelected"
              />
            </v-menu>
          </v-col>
        </v-row>
      </StepShell>

      <!-- Step 2 -->
      <StepShell
        :ref="(el) => setStepRef(2, el)"
        :step_num="2"
        title="Employee position information"
        :complete="step_num > 2"
        :next_page="next_page"
        :prev_page="prev_page"
      >
        <v-row>
          <v-col cols="12">
            <p>
              Is the new hire replacing a former/outgoing one?
              <v-btn-toggle
                :model-value="form.replacement_pos"
                mandatory
                class="ms-2"
                @update:model-value="onReplacementChange"
              >
                <v-btn :value="true">Yes</v-btn>
                <v-btn :value="false">No</v-btn>
              </v-btn-toggle>
            </p>
          </v-col>
        </v-row>

        <v-row>
          <v-col cols="12">
            <p v-if="form.replacement_pos">
              <v-text-field
                v-model="form.former_employee"
                maxlength="50"
                label="Please provide the name of the former/outgoing employee"
                :counter="50"
                :rules="onboardingRules.former_employee"
              />
            </p>
          </v-col>
        </v-row>

        <v-row>
          <v-col cols="12">
            <h4>Please select an employee position</h4>
            <v-input
              :model-value="form.job_title_ids"
              :rules="onboardingRules.job_title_ids"
            >
              <v-container class="job-tree-border-box">
                <v-treeview
                  v-model:activated="form.job_title_ids"
                  v-model:opened="opened_tree_nodes"
                  :items="org_tree.org_tree"
                  item-title="name"
                  item-value="id"
                  activatable
                  active-strategy="single-leaf"
                  open-on-click
                />
              </v-container>
            </v-input>
          </v-col>
        </v-row>

        <v-text-field
          v-if="other_job_title_selected"
          v-model="form.position_descr"
          label="Please provide a brief description of the employee position"
          :counter="100"
          :rules="onboardingRules.position_descr"
        />

        <v-combobox
          v-model="form.selected_roles"
          :items="role_choices"
          label="Select any appropriate employee roles (e.g. 'OSAP Programs') from the drop down and/or enter them in manually."
          multiple
          chips
          clearable
        />
      </StepShell>

      <!-- Step 3 -->
      <StepShell
        :ref="(el) => setStepRef(3, el)"
        :step_num="3"
        title="Employee work-model and location information."
        :complete="step_num > 3"
        :next_page="next_page"
        :prev_page="prev_page"
      >
        <h3>What is the new employee's work model?</h3>
        <v-radio-group
          :model-value="form.work_model_selection"
          @update:model-value="onWorkModelChange"
        >
          <v-radio
            v-for="work_model in work_models"
            :key="work_model"
            :label="xlat[work_model]"
            :value="work_model"
          />
        </v-radio-group>

        <div v-if="form.work_model_selection !== 'remote'">
          <h3>Where in the office will the new employee require an in-office setup?</h3>
          <v-radio-group v-model="form.room_selection">
            <v-radio
              v-for="room in rooms"
              :key="room"
              :label="xlat[room]"
              :value="room"
            />
          </v-radio-group>

          <h3>
            Whereabouts in <b>{{ xlat[form.room_selection] }}</b> will the new employee's workstation be situated? (Optional)
          </h3>
          <v-text-field
            v-model="form.room_sublocation"
            label="Provide a description"
            :counter="100"
          />
        </div>
      </StepShell>

      <!-- Step 4 -->
      <StepShell
        :ref="(el) => setStepRef(4, el)"
        :step_num="4"
        title="Employee hardware requirements."
        :complete="step_num > 4"
        :next_page="next_page"
        :prev_page="prev_page"
      >
        <h3>What hardware configuration should the new employee have?</h3>
        <v-radio-group v-model="form.hw_choice">
          <v-radio
            v-for="hw_config in available_hw_choices"
            :key="hw_config"
            :label="xlat[hw_config]"
            :value="hw_config"
          />
        </v-radio-group>

        <div v-if="show_laptop_explanation">
          <h3>Why does the new employee require a laptop?</h3>
          <v-text-field
            v-model="form.laptop_explanation"
            label="Please provide a brief explanation."
            :counter="100"
            :rules="onboardingRules.laptop_explanation"
          />
        </div>

        <h3>Specify any additional hardware requirements</h3>
        <v-textarea
          v-model="form.extra_hardware_reqs"
          variant="outlined"
          maxlength="200"
        />
      </StepShell>

      <!-- Step 5 -->
      <StepShell
        :ref="(el) => setStepRef(5, el)"
        :step_num="5"
        title="Employee phone requirements."
        :complete="step_num > 5"
        :next_page="next_page"
        :prev_page="prev_page"
      >
        <h3>Personal phone extension options</h3>
        <v-radio-group v-model="form.phone_ext_choice">
          <v-radio
            v-for="choice in phone_ext_options"
            :key="choice"
            :label="xlat[choice]"
            :value="choice"
          />
        </v-radio-group>

        <h3>Shared telephone groups</h3>

        <v-alert
          border="top"
          border-color="info"
          type="info"
          variant="tonal"
          elevation="2"
          class="my-3"
        >
          A <i>call queue</i> routes calls to each line in a set of telephone lines sequentially.
          A <i>ring group</i> routes calls to all lines in a set of telephone lines simultaneously.
        </v-alert>

        <h4>Call queues</h4>
        <v-combobox
          v-model="form.call_queues"
          :items="[]"
          label="Enter in any call queues the new employees' telephone line should belong to."
          multiple
          chips
          clearable
        />

        <h4>Ring groups</h4>
        <v-combobox
          v-model="form.ring_groups"
          :items="[]"
          label="Enter in any ring groups the new employees' telephone line should belong to."
          multiple
          chips
          clearable
        />
      </StepShell>

      <!-- Step 6 -->
      <StepShell
        :ref="(el) => setStepRef(6, el)"
        :step_num="6"
        title="Supplemental Printers."
        :complete="step_num > 6"
        :next_page="next_page"
        :prev_page="prev_page"
      >
        <h3>Select any needed supplementary printers needed by the new employee</h3>
        <v-checkbox
          v-for="supp_print in supp_prints"
          :key="supp_print"
          v-model="form.supp_print_choice"
          :value="supp_print"
          :label="xlat[supp_print]"
          hide-details
        />
      </StepShell>

      <!-- Step 7 -->
      <StepShell
        :ref="(el) => setStepRef(7, el)"
        :step_num="7"
        title="File share locations."
        :complete="step_num > 7"
        :next_page="next_page"
        :prev_page="prev_page"
      >
        <h3>Enter in any required file locations</h3>
        <v-combobox
          v-model="form.selected_file_shares"
          :items="[]"
          label="Enter in any required file share locations"
          multiple
          chips
          clearable
        />
      </StepShell>

      <!-- Step 8 -->
      <StepShell
        :ref="(el) => setStepRef(8, el)"
        :step_num="8"
        title="Supplementary mailing lists and shared email accounts."
        :complete="step_num > 8"
        :next_page="next_page"
        :prev_page="prev_page"
      >
        <h3>Supplementary mailing lists</h3>
        <v-checkbox
          v-for="supp_ml in supp_mls"
          :key="supp_ml"
          v-model="form.supp_ml_choice"
          :value="supp_ml"
          :label="xlat[supp_ml]"
          hide-details
        />

        <br />
        <h3>Shared email accounts</h3>
        <v-combobox
          v-model="form.shared_emails"
          :items="[]"
          multiple
          chips
          clearable
          :rules="onboardingRules.shared_emails"
        >
          <template #label>
            Enter in any shared email accounts required by the new employee (e.g <i>timetabl@queensu.ca</i>)
          </template>
        </v-combobox>
      </StepShell>

      <!-- Step 9 -->
      <StepShell
        :ref="(el) => setStepRef(9, el)"
        :step_num="9"
        title="Supplemental specialised software items."
        :complete="step_num > 9"
        :next_page="next_page"
        :prev_page="prev_page"
      >
        <v-combobox
          v-model="form.spec_software_items"
          :items="[]"
          label="Enter in any required supplemental specialised software items"
          multiple
          chips
          clearable
        />
      </StepShell>

      <!-- Step 10 -->
      <StepShell
        :ref="(el) => setStepRef(10, el)"
        :step_num="10"
        title="Review and submit"
        :prev_page="prev_page"
        submission_step
        :submission_data="submission_data"
        submit_button_label="SUBMIT ONBOARDING REQUEST"
        @ticket_id_set="set_ticket_id"
      >
        <template v-for="section in review_sections" :key="section.num">
          <v-row class="review-section-header">
            <v-col cols="1">{{ section.num }}.</v-col>
            <v-col cols="11"><h4>{{ section.title }}</h4></v-col>
          </v-row>
          <v-row>
            <v-col />
            <v-col cols="11">
              <dl>
                <template v-for="item in section.items" :key="item.label">
                  <dt><b>{{ item.label }}</b></dt>
                  <dd v-if="item.list">
                    <ul>
                      <li v-for="(entry, index) in item.list" :key="index">
                        {{ entry }}
                      </li>
                    </ul>
                  </dd>
                  <dd v-else>
                    {{ item.value }}
                    <i v-if="item.italicNote"> {{ item.italicNote }}</i>
                  </dd>
                </template>
              </dl>
            </v-col>
          </v-row>
        </template>
      </StepShell>
    </v-stepper-vertical>
  </FormShell>
</template>

<script setup>
import { computed, nextTick, reactive, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { useAppStore } from "../store";
import FormShell from "../components/FormShell.vue";
import StepShell from "../components/StepShell.vue";
import {
  buildOnboardingReviewSections,
  buildOnboardingSubmission,
  buildOrgTree,
  createInitialOnboardingState,
  formatIsoDate,
  getAvailableHwChoices,
  getDefaultHwChoice,
  getRoleChoices,
  isOtherJobTitleSelected,
  needsLaptopExplanation,
  onboardingRules
} from "../js_extra/onboarding_form.js";

const route = useRoute();
const store = useAppStore();

const route_type = computed(() => String(route.params.type || ""));
const heading = computed(() => {
  const t = route_type.value;
  return t ? t.charAt(0).toUpperCase() + t.slice(1) + " data request" : "Data request";
});

const stepRefs = {};
function setStepRef(num, el) {
  if (el) {
    stepRefs[num] = el;
  } else {
    delete stepRefs[num];
  }
}

const form = reactive(createInitialOnboardingState());

const step_num = ref(1);
const ticket_id = ref(null);
const startDateFieldRef = ref(null);
const picker_date = ref(null);
const date_menu = ref(false);
const opened_tree_nodes = ref([]);
let isResetting = false;

const xlat = computed(() => store.init_data.xlat);
const work_models = computed(() => store.init_data.work_models);
const rooms = computed(() => store.init_data.rooms);
const phone_ext_options = computed(() => store.init_data.phone_extensions);
const hw_choices = computed(() => store.init_data.hw_choices);
const supp_prints = computed(() => store.init_data.supp_prnts);
const supp_mls = computed(() => store.init_data.supp_mls);

const org_tree = computed(() =>
  buildOrgTree(store.init_data.org_tree, xlat.value)
);

const other_job_title_selected = computed(() =>
  isOtherJobTitleSelected(form.job_title_ids, org_tree.value)
);

const role_choices = computed(() =>
  getRoleChoices(form.job_title_ids, org_tree.value, xlat.value)
);

const available_hw_choices = computed(() =>
  getAvailableHwChoices(hw_choices.value, form.work_model_selection)
);

const show_laptop_explanation = computed(() =>
  needsLaptopExplanation(form.hw_choice)
);

const submission_data = computed(() =>
  buildOnboardingSubmission(form, org_tree.value)
);

const review_sections = computed(() =>
  buildOnboardingReviewSections(submission_data.value.json, xlat.value)
);

function onStartDateFocusChange(isFocused) {
  if (!isFocused && !date_menu.value) {
    startDateFieldRef.value?.validate();
  }
}

watch(date_menu, async (isOpen) => {
  if (!isOpen && !isResetting) {
    await nextTick();
    await startDateFieldRef.value?.validate();
  }
});

async function onStartDateSelected(date) {
  form.start_date = formatIsoDate(date);
  date_menu.value = false;
  await nextTick();
  await startDateFieldRef.value?.validate();
}

async function clearStartDate() {
  date_menu.value = false;
  form.start_date = "";
  picker_date.value = null;
  await nextTick();
  await startDateFieldRef.value?.validate();
}

function onReplacementChange(isReplacement) {
  form.replacement_pos = isReplacement;
  if (!isReplacement) {
    form.former_employee = "";
  }
}

function onWorkModelChange(newWorkModel) {
  const prevWorkModel = form.work_model_selection;
  form.work_model_selection = newWorkModel;

  if (
    (prevWorkModel === "hybrid" && newWorkModel !== "hybrid") ||
    (prevWorkModel !== "hybrid" && newWorkModel === "hybrid")
  ) {
    form.hw_choice = getDefaultHwChoice(newWorkModel);
  }
}

function set_ticket_id(id) {
  ticket_id.value = id;
}

function next_page() {
  step_num.value++;
}

function prev_page() {
  step_num.value--;
}

async function clear_func() {
  isResetting = true;
  try {
    date_menu.value = false;
    picker_date.value = null;
    opened_tree_nodes.value = [];
    ticket_id.value = null;
    step_num.value = 1;
    Object.assign(form, createInitialOnboardingState());

    await Promise.all(
      Object.values(stepRefs).map((step) => step?.reset_step())
    );
  } finally {
    isResetting = false;
  }
}
</script>

<style scoped>
.job-tree-border-box {
  border: 2px solid currentColor;
  border-radius: 5px;
  padding: 3px;
}

.v-input--error .job-tree-border-box {
  border-color: rgb(var(--v-theme-error));
}

.review-section-header {
  background-color: #0d47a1;
  color: white;
}
</style>
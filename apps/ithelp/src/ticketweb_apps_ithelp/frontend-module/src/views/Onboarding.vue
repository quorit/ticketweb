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
        ref="step1"
        :step_num="1"
        title="Employee HR info"
        :complete="step_num > 1"
        :next_page="next_page"
      >
        <v-row>
          <v-col cols="6">
            <v-text-field
              v-model="employee_name"
              maxlength="50"
              label="Employee full name"
              :counter="50"
              :rules="[(v) => !!v || 'Employee full name is required']"
            />
          </v-col>
          <v-col cols="6">
            <v-text-field
              v-model="employee_net_id"
              maxlength="50"
              :counter="50"
              label="Employee net id (optional)"
              :rules="netID_Rules"
            />
          </v-col>
        </v-row>

        <v-row>
          <v-col cols="6">
            <v-menu
              v-model="date_menu"
              :close-on-content-click="false"
              transition="scale-transition"
              min-width="auto"
            >
              <template #activator="{ props: menuProps }">
                <v-text-field
                  :model-value="start_date"
                  label="Start date"
                  prepend-icon="mdi-calendar"
                  readonly
                  clearable
                  :rules="startDateRules"
                  v-bind="menuProps"
                  @click:clear="clear_start_date"
                />
              </template>
              <v-date-picker
                v-model="picker_date"
                @update:model-value="on_start_date_selected"
              />
            </v-menu>
          </v-col>
        </v-row>
      </StepShell>

      <!-- Step 2 -->
      <StepShell
        ref="step2"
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
              <v-btn-toggle v-model="replacement_pos" mandatory class="ms-2">
                <v-btn :value="0">Yes</v-btn>
                <v-btn :value="1">No</v-btn>
              </v-btn-toggle>
            </p>
          </v-col>
        </v-row>

        <v-row>
          <v-col cols="12">
            <p v-if="replacement_pos === 0">
              <v-text-field
                v-model="former_employee"
                maxlength="50"
                label="Please provide the name of the former/outgoing employee"
                :counter="50"
                :rules="[(v) => !!v || 'Answer is required']"
              />
            </p>
          </v-col>
        </v-row>

        <v-row>
          <v-col cols="12">
            <h4>Please select an employee position</h4>
            <v-input
              :model-value="job_title_ids"
              :rules="[(v) => (v && v.length > 0) || 'You must select a job title']"
            >
              <v-container class="job-tree-border-box">
                <v-treeview
                  v-model:activated="job_title_ids"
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
          v-model="position_descr"
          label="Please provide a brief description of the employee position"
          :counter="100"
          :rules="[(v) => !!v || 'Input required']"
        />

        <v-combobox
          v-model="selected_roles"
          :items="role_choices"
          label="Select any appropriate employee roles (e.g. 'OSAP Programs') from the drop down and/or enter them in manually."
          multiple
          chips
          clearable
        />
      </StepShell>

      <!-- Step 3 -->
      <StepShell
        ref="step3"
        :step_num="3"
        title="Employee work-model and location information."
        :complete="step_num > 3"
        :next_page="next_page"
        :prev_page="prev_page"
      >
        <h3>What is the new employee's work model?</h3>
        <v-radio-group v-model="work_model_selection">
          <v-radio
            v-for="work_model in work_models"
            :key="work_model"
            :label="xlat[work_model]"
            :value="work_model"
          />
        </v-radio-group>

        <div v-if="work_model_selection !== 'remote'">
          <h3>Where in the office will the new employee require an in-office setup?</h3>
          <v-radio-group v-model="room_selection">
            <v-radio
              v-for="room in rooms"
              :key="room"
              :label="xlat[room]"
              :value="room"
            />
          </v-radio-group>

          <h3>
            Whereabouts in <b>{{ xlat[room_selection] }}</b> will the new employee's workstation be situated? (Optional)
          </h3>
          <v-text-field
            v-model="room_sublocation"
            label="Provide a description"
            :counter="100"
          />
        </div>
      </StepShell>

      <!-- Step 4 -->
      <StepShell
        ref="step4"
        :step_num="4"
        title="Employee hardware requirements."
        :complete="step_num > 4"
        :next_page="next_page"
        :prev_page="prev_page"
      >
        <h3>What hardware configuration should the new employee have?</h3>
        <v-radio-group v-model="hw_choice">
          <v-radio
            v-for="hw_config in work_model_selection === 'hybrid'
              ? hw_choices['hybrid']
              : hw_choices['other']"
            :key="hw_config"
            :label="xlat[hw_config]"
            :value="hw_config"
          />
        </v-radio-group>

        <div v-if="hw_choice === 'hw_choice2' || hw_choice === 'hw_choice4'">
          <h3>Why does the new employee require a laptop?</h3>
          <v-text-field
            v-model="laptop_explanation"
            label="Please provide a brief explanation."
            :counter="100"
            :rules="[(v) => !!v || 'Input required']"
          />
        </div>

        <h3>Specify any additional hardware requirements</h3>
        <v-textarea
          v-model="extra_hardware_reqs"
          variant="outlined"
          maxlength="200"
        />
      </StepShell>

      <!-- Step 5 -->
      <StepShell
        ref="step5"
        :step_num="5"
        title="Employee phone requirements."
        :complete="step_num > 5"
        :next_page="next_page"
        :prev_page="prev_page"
      >
        <h3>Personal phone extension options</h3>
        <v-radio-group v-model="phone_ext_choice">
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
          v-model="call_queues"
          :items="[]"
          label="Enter in any call queues the new employees' telephone line should belong to."
          multiple
          chips
          clearable
        />

        <h4>Ring groups</h4>
        <v-combobox
          v-model="ring_groups"
          :items="[]"
          label="Enter in any ring groups the new employees' telephone line should belong to."
          multiple
          chips
          clearable
        />
      </StepShell>

      <!-- Step 6 -->
      <StepShell
        ref="step6"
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
          v-model="supp_print_choice"
          :value="supp_print"
          :label="xlat[supp_print]"
          hide-details
        />
      </StepShell>

      <!-- Step 7 -->
      <StepShell
        ref="step7"
        :step_num="7"
        title="File share locations."
        :complete="step_num > 7"
        :next_page="next_page"
        :prev_page="prev_page"
      >
        <h3>Enter in any required file locations</h3>
        <v-combobox
          v-model="selected_file_shares"
          :items="[]"
          label="Enter in any required file share locations"
          multiple
          chips
          clearable
        />
      </StepShell>

      <!-- Step 8 -->
      <StepShell
        ref="step8"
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
          v-model="supp_ml_choice"
          :value="supp_ml"
          :label="xlat[supp_ml]"
          hide-details
        />

        <br />
        <h3>Shared email accounts</h3>
        <v-combobox
          v-model="shared_emails"
          :items="[]"
          multiple
          chips
          clearable
          :rules="shared_email_rules"
        >
          <template #label>
            Enter in any shared email accounts required by the new employee (e.g <i>timetabl@queensu.ca</i>)
          </template>
        </v-combobox>
      </StepShell>

      <!-- Step 9 -->
      <StepShell
        ref="step9"
        :step_num="9"
        title="Supplemental specialised software items."
        :complete="step_num > 9"
        :next_page="next_page"
        :prev_page="prev_page"
      >
        <v-combobox
          v-model="spec_software_items"
          :items="[]"
          label="Enter in any required supplemental specialised software items"
          multiple
          chips
          clearable
        />
      </StepShell>

      <!-- Step 10 -->
      <StepShell
        ref="step10"
        :step_num="10"
        title="Review and submit"
        :prev_page="prev_page"
        submission_step
        :submission_data="submission_data"
        submit_button_label="SUBMIT ONBOARDING REQUEST"
        @ticket_id_set="set_ticket_id"
      >
        <v-row style="background-color: #0D47A1; color: white">
          <v-col cols="1">1.</v-col>
          <v-col cols="11"><h4>Employee HR Info</h4></v-col>
        </v-row>
        <v-row>
          <v-col />
          <v-col cols="11">
            <dl>
              <dt><b>Employee full name</b></dt>
              <dd>{{ submission_data.json.employee_name }}</dd>

              <dt v-if="'employee_net_id' in submission_data.json"><b>Employee net id</b></dt>
              <dd v-if="'employee_net_id' in submission_data.json">
                {{ submission_data.json.employee_net_id }}
              </dd>

              <dt><b>Start date</b></dt>
              <dd>{{ submission_data.json.start_date }}</dd>
            </dl>
          </v-col>
        </v-row>

        <v-row style="background-color: #0D47A1; color: white">
          <v-col cols="1">2.</v-col>
          <v-col cols="11"><h4>Employee Position Info</h4></v-col>
        </v-row>
        <v-row>
          <v-col />
          <v-col cols="11">
            <dl>
              <dt><b>Is the employee replacing a former/outgoing one?</b></dt>
              <dd>{{ submission_data.json.replacement_pos ? "Yes" : "No" }}</dd>

              <dt v-if="submission_data.json.replacement_pos">
                <b>Name of former/outgoing employee</b>
              </dt>
              <dd v-if="submission_data.json.replacement_pos">
                {{ submission_data.json.former_employee }}
              </dd>

              <dt><b>Employee position</b></dt>
              <dd
                v-if="
                  submission_data.json.job_title_path &&
                  submission_data.json.job_title_path.job_title_type === 'standard'
                "
              >
                {{
                  submission_data.json.job_title_path.job_title_path
                    .map((x) => xlat[x])
                    .join(" >> ")
                }}
              </dd>
              <dd v-else-if="submission_data.json.job_title_path">
                {{ submission_data.json.job_title_path.position_descr }} <i>(manually input)</i>
              </dd>

              <dt v-if="'selected_roles' in submission_data.json"><b>Job roles</b></dt>
              <dd v-if="'selected_roles' in submission_data.json">
                <ul>
                  <li v-for="(role, index) in submission_data.json.selected_roles" :key="index">
                    {{ role }}
                  </li>
                </ul>
              </dd>
            </dl>
          </v-col>
        </v-row>

        <v-row style="background-color: #0D47A1; color: white">
          <v-col cols="1">3.</v-col>
          <v-col cols="11"><h4>Employee Work-Model and Location Info</h4></v-col>
        </v-row>
        <v-row>
          <v-col />
          <v-col cols="11">
            <dl>
              <dt><b>Employee work model</b></dt>
              <dd>{{ xlat[submission_data.json.work_model_selection] }}</dd>

              <dt v-if="'room_selection' in submission_data.json">
                <b>Employee in-office location</b>
              </dt>
              <dd v-if="'room_selection' in submission_data.json">
                {{ xlat[submission_data.json.room_selection] }}
              </dd>

              <dt v-if="'room_sublocation' in submission_data.json">
                <b>Employee sublocation</b>
              </dt>
              <dd v-if="'room_sublocation' in submission_data.json">
                {{ submission_data.json.room_sublocation }}
              </dd>
            </dl>
          </v-col>
        </v-row>

        <v-row style="background-color: #0D47A1; color: white">
          <v-col cols="1">4.</v-col>
          <v-col cols="11"><h4>Employee Hardware Requirements</h4></v-col>
        </v-row>
        <v-row>
          <v-col />
          <v-col cols="11">
            <dl>
              <dt><b>Employee hardware configuration</b></dt>
              <dd>{{ xlat[submission_data.json.hw_choice] }}</dd>

              <dt v-if="'laptop_explanation' in submission_data.json">
                <b>Reason for provision of laptop</b>
              </dt>
              <dd v-if="'laptop_explanation' in submission_data.json">
                {{ submission_data.json.laptop_explanation }}
              </dd>

              <dt v-if="'extra_hardware_reqs' in submission_data.json">
                <b>Extra hardware requirements</b>
              </dt>
              <dd v-if="'extra_hardware_reqs' in submission_data.json">
                {{ submission_data.json.extra_hardware_reqs }}
              </dd>
            </dl>
          </v-col>
        </v-row>

        <v-row style="background-color: #0D47A1; color: white">
          <v-col cols="1">5.</v-col>
          <v-col cols="11"><h4>Employee Phone Requirements</h4></v-col>
        </v-row>
        <v-row>
          <v-col />
          <v-col cols="11">
            <dl>
              <dt v-if="'phone_ext_choice' in submission_data.json">
                <b>Personal phone extension info</b>
              </dt>
              <dd v-if="'phone_ext_choice' in submission_data.json">
                {{ xlat[submission_data.json.phone_ext_choice] }}
              </dd>

              <dt v-if="'call_queues' in submission_data.json"><b>Call queues</b></dt>
              <dd v-if="'call_queues' in submission_data.json">
                <ul>
                  <li
                    v-for="(call_queue, index) in submission_data.json.call_queues"
                    :key="index"
                  >
                    {{ call_queue }}
                  </li>
                </ul>
              </dd>

              <dt v-if="'ring_groups' in submission_data.json"><b>Ring groups</b></dt>
              <dd v-if="'ring_groups' in submission_data.json">
                <ul>
                  <li
                    v-for="(ring_group, index) in submission_data.json.ring_groups"
                    :key="index"
                  >
                    {{ ring_group }}
                  </li>
                </ul>
              </dd>
            </dl>
          </v-col>
        </v-row>

        <v-row style="background-color: #0D47A1; color: white">
          <v-col cols="1">6.</v-col>
          <v-col cols="11"><h4>Supplemental Printers</h4></v-col>
        </v-row>
        <v-row>
          <v-col />
          <v-col cols="11">
            <dl>
              <dt v-if="'supp_print_choice' in submission_data.json">
                <b>Supplemental printers needed by new employee</b>
              </dt>
              <dd v-if="'supp_print_choice' in submission_data.json">
                <ul>
                  <li
                    v-for="(supp_prnt, index) in submission_data.json.supp_print_choice"
                    :key="index"
                  >
                    {{ xlat[supp_prnt] }}
                  </li>
                </ul>
              </dd>
            </dl>
          </v-col>
        </v-row>

        <v-row style="background-color: #0D47A1; color: white">
          <v-col cols="1">7.</v-col>
          <v-col cols="11"><h4>File Share Locations</h4></v-col>
        </v-row>
        <v-row>
          <v-col />
          <v-col cols="11">
            <dl>
              <dt v-if="'selected_file_shares' in submission_data.json">
                <b>File share locations needed by new employee</b>
              </dt>
              <dd v-if="'selected_file_shares' in submission_data.json">
                <ul>
                  <li
                    v-for="(selected_file_share, index) in submission_data.json.selected_file_shares"
                    :key="index"
                  >
                    {{ selected_file_share }}
                  </li>
                </ul>
              </dd>
            </dl>
          </v-col>
        </v-row>

        <v-row style="background-color: #0D47A1; color: white">
          <v-col cols="1">8.</v-col>
          <v-col cols="11"><h4>Supplementary Mailing Lists and Shared Email Accounts</h4></v-col>
        </v-row>
        <v-row>
          <v-col />
          <v-col cols="11">
            <dl>
              <dt v-if="'supp_ml_choice' in submission_data.json">
                <b>Supplementary mailing lists needed by new employee</b>
              </dt>
              <dd v-if="'supp_ml_choice' in submission_data.json">
                <ul>
                  <li
                    v-for="(selected_ml, index) in submission_data.json.supp_ml_choice"
                    :key="index"
                  >
                    {{ xlat[selected_ml] }}
                  </li>
                </ul>
              </dd>

              <dt v-if="'shared_emails' in submission_data.json">
                <b>Shared email accounts needed by new employee</b>
              </dt>
              <dd v-if="'shared_emails' in submission_data.json">
                <ul>
                  <li
                    v-for="(shared_email, index) in submission_data.json.shared_emails"
                    :key="index"
                  >
                    {{ shared_email }}
                  </li>
                </ul>
              </dd>
            </dl>
          </v-col>
        </v-row>

        <v-row style="background-color: #0D47A1; color: white">
          <v-col cols="1">9.</v-col>
          <v-col cols="11"><h4>Supplementary Specialised Software Items</h4></v-col>
        </v-row>
        <v-row>
          <v-col />
          <v-col cols="11">
            <dl>
              <dt v-if="'spec_software_items' in submission_data.json">
                <b>Supplementary specialised software items required by new employee</b>
              </dt>
              <dd v-if="'spec_software_items' in submission_data.json">
                <ul>
                  <li
                    v-for="(selected_item, index) in submission_data.json.spec_software_items"
                    :key="index"
                  >
                    {{ selected_item }}
                  </li>
                </ul>
              </dd>
            </dl>
          </v-col>
        </v-row>
      </StepShell>
    </v-stepper-vertical>
  </FormShell>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { useAppStore } from "../store";
import FormShell from "../components/FormShell.vue";
import StepShell from "../components/StepShell.vue";

const route = useRoute();
const store = useAppStore();

const route_type = computed(() => String(route.params.type || ""));
const heading = computed(() => {
  const t = route_type.value;
  return t ? t.charAt(0).toUpperCase() + t.slice(1) + " data request" : "Data request";
});

const step1 = ref(null);
const step2 = ref(null);
const step3 = ref(null);
const step4 = ref(null);
const step5 = ref(null);
const step6 = ref(null);
const step7 = ref(null);
const step8 = ref(null);
const step9 = ref(null);
const step10 = ref(null);

const step_num = ref(1);
const ticket_id = ref(null);

const employee_name = ref("");
const employee_net_id = ref("");
const start_date = ref("");
const picker_date = ref(null);
const date_menu = ref(false);

const replacement_pos = ref(0);
const former_employee = ref("");
const job_title_ids = ref([]);
const opened_tree_nodes = ref([]);
const position_descr = ref("");
const selected_roles = ref([]);

const work_model_selection = ref("hybrid");
const room_selection = ref("gor110");
const room_sublocation = ref("");

const hw_choice = ref("hw_choice1");
const laptop_explanation = ref("");
const extra_hardware_reqs = ref("");

const phone_ext_choice = ref("has_phone_not_required");
const call_queues = ref([]);
const ring_groups = ref([]);

const supp_print_choice = ref([]);
const selected_file_shares = ref([]);
const supp_ml_choice = ref([]);
const shared_emails = ref([]);
const spec_software_items = ref([]);

const netID_Rules = [
  (v) => /^([a-z0-9])*$/.test(v || "") || "Must be lower-case alphanumeric"
];

const startDateRules = [(v) => !!v || "Start date is required"];

const shared_email_rules = [
  (v) => {
    if (!Array.isArray(v)) return true;
    for (const email of v) {
      if (!/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(email)) {
        return `Invalid email: '${email}'`;
      }
    }
    return true;
  }
];

function format_iso_date(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function on_start_date_selected(date) {
  start_date.value = format_iso_date(date);
  date_menu.value = false;
}

function clear_start_date() {
  start_date.value = "";
  picker_date.value = null;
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
  date_menu.value = false;
  start_date.value = "";
  picker_date.value = null;
  job_title_ids.value = [];
  opened_tree_nodes.value = [];
  employee_name.value = "";
  employee_net_id.value = "";
  replacement_pos.value = 0;
  step_num.value = 1;
  former_employee.value = "";
  position_descr.value = "";
  selected_roles.value = [];
  work_model_selection.value = "hybrid";
  room_selection.value = "gor110";
  room_sublocation.value = "";
  phone_ext_choice.value = "has_phone_not_required";
  hw_choice.value = "hw_choice1";
  laptop_explanation.value = "";
  supp_print_choice.value = [];
  supp_ml_choice.value = [];
  selected_file_shares.value = [];
  extra_hardware_reqs.value = "";
  call_queues.value = [];
  ring_groups.value = [];
  spec_software_items.value = [];
  shared_emails.value = [];

  await Promise.all(
    [step1, step2, step3, step4, step5, step6, step7, step8, step9, step10].map(
      (stepRef) => stepRef.value?.reset_step()
    )
  );
}

const xlat = computed(() => store.init_data.xlat);
const work_models = computed(() => store.init_data.work_models);
const rooms = computed(() => store.init_data.rooms);
const phone_ext_options = computed(() => store.init_data.phone_extensions);
const hw_choices = computed(() => store.init_data.hw_choices);
const supp_prints = computed(() => store.init_data.supp_prnts);
const supp_mls = computed(() => store.init_data.supp_mls);

const org_tree = computed(() => {
  const job_title_id_map = [];
  const org_tree_init = store.init_data.org_tree;

  function build_tree_data(parent_path, tree, labels) {
    const result_list = [];
    for (const key of Object.keys(tree)) {
      const live_id = job_title_id_map.length;
      const new_path = [...parent_path, key];
      job_title_id_map.push(new_path);

      const child = tree[key];
      const node = {
        id: live_id,
        name: labels[key]
      };
      if (!Array.isArray(child)) {
        node.children = build_tree_data(new_path, child, labels);
      }
      result_list.push(node);
    }
    return result_list;
  }

  const org_tree_data = build_tree_data([], org_tree_init, xlat.value);
  org_tree_data.push({
    id: job_title_id_map.length,
    name: "Other..."
  });

  return {
    org_tree_init,
    org_tree: org_tree_data,
    job_title_id_map
  };
});

const other_job_title_selected = computed(() => {
  if (job_title_ids.value.length > 0) {
    return job_title_ids.value[0] === org_tree.value.job_title_id_map.length;
  }
  return false;
});

const role_choices = computed(() => {
  if (job_title_ids.value.length === 0 || other_job_title_selected.value) {
    return [];
  }
  const job_title_id = job_title_ids.value[0];
  const path = org_tree.value.job_title_id_map[job_title_id];
  let child = org_tree.value.org_tree_init;
  for (const element of path) {
    child = child[element];
  }
  if (!Array.isArray(child)) {
    return [];
  }
  return child.map((x) => xlat.value[x]);
});

const job_title_path = computed(() => {
  if (job_title_ids.value.length === 0) {
    return null;
  }
  if (other_job_title_selected.value) {
    return {
      job_title_type: "other",
      position_descr: position_descr.value
    };
  }
  const job_title_id = job_title_ids.value[0];
  return {
    job_title_type: "standard",
    job_title_path: org_tree.value.job_title_id_map[job_title_id]
  };
});

const submission_data = computed(() => {
  const json = {
    start_date: start_date.value,
    employee_name: employee_name.value,
    job_title_path: job_title_path.value,
    replacement_pos: !replacement_pos.value,
    work_model_selection: work_model_selection.value,
    hw_choice: hw_choice.value,
    phone_ext_choice: phone_ext_choice.value
  };

  if (selected_roles.value.length > 0) {
    json.selected_roles = selected_roles.value;
  }
  if (employee_net_id.value) {
    json.employee_net_id = employee_net_id.value;
  }
  if (!replacement_pos.value) {
    json.former_employee = former_employee.value;
  }
  if (work_model_selection.value !== "remote") {
    json.room_selection = room_selection.value;
    if (room_sublocation.value) {
      json.room_sublocation = room_sublocation.value;
    }
  }
  if (call_queues.value.length > 0) {
    json.call_queues = call_queues.value;
  }
  if (ring_groups.value.length > 0) {
    json.ring_groups = ring_groups.value;
  }
  if (hw_choice.value === "hw_choice2" || hw_choice.value === "hw_choice4") {
    json.laptop_explanation = laptop_explanation.value;
  }
  if (extra_hardware_reqs.value) {
    json.extra_hardware_reqs = extra_hardware_reqs.value;
  }
  if (supp_print_choice.value.length > 0) {
    json.supp_print_choice = supp_print_choice.value;
  }
  if (selected_file_shares.value.length > 0) {
    json.selected_file_shares = selected_file_shares.value;
  }
  if (spec_software_items.value.length > 0) {
    json.spec_software_items = spec_software_items.value;
  }
  if (supp_ml_choice.value.length > 0) {
    json.supp_ml_choice = supp_ml_choice.value;
  }
  if (shared_emails.value.length > 0) {
    json.shared_emails = shared_emails.value;
  }

  return {
    json,
    attachments: []
  };
});

watch(work_model_selection, (new_val, old_val) => {
  if (old_val === "hybrid" && new_val !== "hybrid") {
    hw_choice.value = "hw_choice3";
  } else if (old_val !== "hybrid" && new_val === "hybrid") {
    hw_choice.value = "hw_choice1";
  }
});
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
</style>
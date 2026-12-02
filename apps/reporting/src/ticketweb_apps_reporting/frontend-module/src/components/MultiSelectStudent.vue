<template>
  <v-container>
    <v-card rounded="0">
      <v-card-title class="text-h4">
        Programs and Plans (if applicable)
      </v-card-title>
      <v-toolbar color="blue-lighten-2">
        <v-toolbar-title>Commonly selected programs</v-toolbar-title>
      </v-toolbar>

      <v-expansion-panels v-model="open_prog_plans" multiple>
        <v-expansion-panel
          v-for="faculty in Object.keys(faculties)"
          :key="faculty"
          :value="faculty"
          eager
        >
          <v-expansion-panel-title>
            {{ faculties[faculty]["longhand"] + " (" + faculty + ")" }}
          </v-expansion-panel-title>
          <v-expansion-panel-text>
            <SelectListStudent
              v-model="progs_selected_by_faculty[faculty]"
              heading="Select All Programs"
              :list_vals="faculties[faculty]['progs']"
              @errordetected="error_detected(faculty)"
            />
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>

      <v-toolbar color="blue-lighten-2">
        <v-toolbar-title>Other programs and plans</v-toolbar-title>
      </v-toolbar>
      <v-card-text>
        <v-combobox
          v-model="other_plans_progs_selected"
          :items="[]"
          multiple
          chips
          closable-chips
        >
          <template #label>
            Enter other programs and plans manually here.
          </template>
        </v-combobox>
      </v-card-text>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, watch } from "vue";
import SelectListStudent from "../components/SelectListStudent.vue";

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({})
  },
  faculties: {
    type: Object,
    required: true
  },
  heading: String
});

const emit = defineEmits(["update:modelValue"]);

function progs_selected_by_faculty_from_value(val) {
  const source = val || {};
  const result = {};
  for (const faculty in props.faculties) {
    result[faculty] = {};
  }
  if ("common_progs" in source) {
    for (const faculty in source.common_progs) {
      result[faculty] = JSON.parse(JSON.stringify(source.common_progs[faculty]));
    }
  }
  return result;
}

function other_plans_progs_from_value(val) {
  const source = val || {};
  if ("other_plans_progs" in source) {
    return [...source.other_plans_progs];
  }
  return [];
}

const progs_selected_by_faculty = ref(
  progs_selected_by_faculty_from_value(props.modelValue)
);
const other_plans_progs_selected = ref(
  other_plans_progs_from_value(props.modelValue)
);
const open_prog_plans = ref([]);

function error_detected(panelKey) {
  if (!open_prog_plans.value.includes(panelKey)) {
    open_prog_plans.value = [...open_prog_plans.value, panelKey];
  }
}

function emit_new_value_maybe() {
  const emit_result = {};
  let common_progs_selected = false;

  for (const faculty in progs_selected_by_faculty.value) {
    if (Object.keys(progs_selected_by_faculty.value[faculty]).length > 0) {
      common_progs_selected = true;
      break;
    }
  }

  if (common_progs_selected) {
    emit_result.common_progs = {};
    for (const faculty in progs_selected_by_faculty.value) {
      if (Object.keys(progs_selected_by_faculty.value[faculty]).length > 0) {
        emit_result.common_progs[faculty] = JSON.parse(
          JSON.stringify(progs_selected_by_faculty.value[faculty])
        );
      }
    }
  }

  if (other_plans_progs_selected.value.length > 0) {
    emit_result.other_plans_progs = [...other_plans_progs_selected.value];
  }

  if (JSON.stringify(emit_result) !== JSON.stringify(props.modelValue)) {
    emit("update:modelValue", emit_result);
  }
}

watch(
  () => props.modelValue,
  (v) => {
    const ideal_by_faculty = progs_selected_by_faculty_from_value(v);
    if (
      JSON.stringify(ideal_by_faculty) !==
      JSON.stringify(progs_selected_by_faculty.value)
    ) {
      progs_selected_by_faculty.value = ideal_by_faculty;
    }

    const ideal_other = other_plans_progs_from_value(v);
    if (
      JSON.stringify(ideal_other) !==
      JSON.stringify(other_plans_progs_selected.value)
    ) {
      other_plans_progs_selected.value = ideal_other;
    }
  },
  { immediate: true, deep: true }
);

watch(progs_selected_by_faculty, emit_new_value_maybe, { deep: true });
watch(other_plans_progs_selected, emit_new_value_maybe, { deep: true });
</script>
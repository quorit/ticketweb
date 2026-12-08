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
          <v-expansion-panel-title
            :class="{ 'text-error': facultyErrors[faculty] }"
          >
            <v-icon
              v-if="facultyErrors[faculty]"
              icon="mdi-alert-circle"
              class="me-2"
            />
            {{ faculties[faculty]["longhand"] + " (" + faculty + ")" }}
          </v-expansion-panel-title>
          <v-expansion-panel-text>
            <SelectListStudent
              :model-value="commonProgs[faculty] ?? {}"
              heading="Select All Programs"
              :list_vals="faculties[faculty]['progs']"
              @update:model-value="(val) => updateFaculty(faculty, val)"
              @update:has-error="(hasError) => onFacultyErrorChange(faculty, hasError)"
            />
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>

      <v-toolbar color="blue-lighten-2">
        <v-toolbar-title>Other programs and plans</v-toolbar-title>
      </v-toolbar>
      <v-card-text>
        <v-combobox
          :model-value="otherPlansProgs"
          :items="[]"
          multiple
          chips
          closable-chips
          @update:model-value="updateOtherPlans"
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
import { computed, ref } from "vue";
import SelectListStudent from "../components/SelectListStudent.vue";

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({})
  },
  faculties: {
    type: Object,
    required: true
  }
});

const emit = defineEmits(["update:modelValue"]);

const commonProgs = computed(() => props.modelValue?.common_progs ?? {});
const otherPlansProgs = computed(() => props.modelValue?.other_plans_progs ?? []);

const open_prog_plans = ref([]);
const facultyErrors = ref({});

function onFacultyErrorChange(faculty, hasError) {
  facultyErrors.value[faculty] = hasError;
  if (hasError && !open_prog_plans.value.includes(faculty)) {
    open_prog_plans.value = [...open_prog_plans.value, faculty];
  }
}

function buildNextValue(nextCommonProgs, nextOtherPlansProgs) {
  const result = {};
  if (Object.keys(nextCommonProgs).length > 0) {
    result.common_progs = nextCommonProgs;
  }
  if (nextOtherPlansProgs.length > 0) {
    result.other_plans_progs = nextOtherPlansProgs;
  }
  return result;
}

function updateFaculty(faculty, selected) {
  const nextCommonProgs = { ...commonProgs.value };
  if (selected && Object.keys(selected).length > 0) {
    nextCommonProgs[faculty] = selected;
  } else {
    delete nextCommonProgs[faculty];
  }
  emit(
    "update:modelValue",
    buildNextValue(nextCommonProgs, [...otherPlansProgs.value])
  );
}

function updateOtherPlans(selected) {
  const nextOther = Array.isArray(selected) ? [...selected] : [];
  emit(
    "update:modelValue",
    buildNextValue({ ...commonProgs.value }, nextOther)
  );
}
</script>
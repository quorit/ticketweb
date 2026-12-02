<template>
  <v-input :rules="progsSelectRules" :model-value="modelValue">
    <v-container class="programs-border-box">
      <v-card rounded="0">
        <v-card-title class="text-h4">
          Programs
        </v-card-title>
        <v-toolbar color="blue-lighten-2">
          <v-toolbar-title>First year</v-toolbar-title>
        </v-toolbar>
        <v-container>
          <v-row>
            <v-col
              v-for="faculty in Object.keys(faculties)"
              :key="faculty"
              cols="6"
            >
              <SelectList
                v-model="progs_selected_by_faculty[faculty]"
                :list_data="{ heading: faculty, items: faculties[faculty] }"
              />
            </v-col>
          </v-row>
        </v-container>
        <v-toolbar color="blue-lighten-2">
          <v-toolbar-title>Upper Year</v-toolbar-title>
        </v-toolbar>
        <v-card-text>
          <v-combobox
            v-model="upper_year_progs_selected"
            :items="[]"
            multiple
            chips
            closable-chips
          >
            <template #label>
              Enter programs manually here.
            </template>
          </v-combobox>
        </v-card-text>
      </v-card>
    </v-container>
  </v-input>
</template>

<script setup>
import { ref, watch } from "vue";
import SelectList from "../components/SelectList.vue";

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

function emptyByFaculty() {
  const result = {};
  for (const faculty in props.faculties) {
    result[faculty] = [];
  }
  return result;
}

const progs_selected_by_faculty = ref(emptyByFaculty());
const upper_year_progs_selected = ref([]);

const progsSelectRules = [
  (v) => {
    if (!v || (!("first_year" in v) && !("upper_year" in v))) {
      return "You must specify one or more programs.";
    }
    return true;
  }
];

function set_model_maybe() {
  const emit_result = {};
  let first_year_selected = false;

  for (const faculty in progs_selected_by_faculty.value) {
    if (progs_selected_by_faculty.value[faculty].length > 0) {
      first_year_selected = true;
      break;
    }
  }

  if (first_year_selected) {
    emit_result.first_year = {};
    for (const faculty in progs_selected_by_faculty.value) {
      const progs_selected = progs_selected_by_faculty.value[faculty];
      if (progs_selected.length > 0) {
        emit_result.first_year[faculty] = [...progs_selected];
      }
    }
  }

  if (upper_year_progs_selected.value.length > 0) {
    emit_result.upper_year = [...upper_year_progs_selected.value];
  }

  if (JSON.stringify(emit_result) !== JSON.stringify(props.modelValue)) {
    emit("update:modelValue", emit_result);
  }
}

watch(
  () => props.modelValue,
  (v) => {
    const val = v || {};
    const ideal_by_faculty = emptyByFaculty();

    if ("first_year" in val) {
      for (const faculty in val.first_year) {
        ideal_by_faculty[faculty] = [...val.first_year[faculty]];
      }
    }
    if (
      JSON.stringify(ideal_by_faculty) !==
      JSON.stringify(progs_selected_by_faculty.value)
    ) {
      progs_selected_by_faculty.value = ideal_by_faculty;
    }

    const ideal_upper_year = "upper_year" in val ? [...val.upper_year] : [];
    if (
      JSON.stringify(ideal_upper_year) !==
      JSON.stringify(upper_year_progs_selected.value)
    ) {
      upper_year_progs_selected.value = ideal_upper_year;
    }
  },
  { immediate: true, deep: true }
);

watch(progs_selected_by_faculty, set_model_maybe, { deep: true });
watch(upper_year_progs_selected, set_model_maybe, { deep: true });
</script>

<style scoped>
.programs-border-box {
  border: 2px solid currentColor;
  border-radius: 5px;
  padding: 3px;
}

.v-input--error .programs-border-box {
  border-color: rgb(var(--v-theme-error));
}
</style>
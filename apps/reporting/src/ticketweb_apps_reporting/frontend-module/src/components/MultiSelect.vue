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
                :model-value="firstYearSelected[faculty] ?? []"
                :list_data="{ heading: faculty, items: faculties[faculty] }"
                @update:model-value="(val) => updateFaculty(faculty, val)"
              />
            </v-col>
          </v-row>
        </v-container>
        <v-toolbar color="blue-lighten-2">
          <v-toolbar-title>Upper Year</v-toolbar-title>
        </v-toolbar>
        <v-card-text>
          <v-combobox
            :model-value="upperYearSelected"
            :items="[]"
            multiple
            chips
            closable-chips
            @update:model-value="updateUpperYear"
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
import { computed } from "vue";
import SelectList from "../components/SelectList.vue";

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

const firstYearSelected = computed(() => props.modelValue?.first_year ?? {});
const upperYearSelected = computed(() => props.modelValue?.upper_year ?? []);

const progsSelectRules = [
  (v) => {
    if (!v || (!("first_year" in v) && !("upper_year" in v))) {
      return "You must specify one or more programs.";
    }
    return true;
  }
];

function buildNextValue(nextFirstYear, nextUpperYear) {
  const result = {};
  if (Object.keys(nextFirstYear).length > 0) {
    result.first_year = nextFirstYear;
  }
  if (nextUpperYear.length > 0) {
    result.upper_year = nextUpperYear;
  }
  return result;
}

function updateFaculty(faculty, selected) {
  const nextFirstYear = { ...firstYearSelected.value };
  if (selected && selected.length > 0) {
    nextFirstYear[faculty] = [...selected];
  } else {
    delete nextFirstYear[faculty];
  }
  emit(
    "update:modelValue",
    buildNextValue(nextFirstYear, [...upperYearSelected.value])
  );
}

function updateUpperYear(selected) {
  const nextUpperYear = Array.isArray(selected) ? [...selected] : [];
  emit(
    "update:modelValue",
    buildNextValue({ ...firstYearSelected.value }, nextUpperYear)
  );
}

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



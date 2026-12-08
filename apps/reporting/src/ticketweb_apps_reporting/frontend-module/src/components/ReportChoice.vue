<template>
  <v-card>
    <v-card-title>
      Source of report
    </v-card-title>
    <v-container>
      <v-select
        :model-value="selectedSource"
        :items="comboboxChoices"
        label="Select a source"
        :rules="[(v) => !!v || 'Source selection required']"
        variant="outlined"
        @update:model-value="onSourceChange"
      />

      <v-text-field
        v-if="selectedSource === 'other'"
        :model-value="otherDescription"
        maxlength="50"
        :counter="50"
        :rules="[(v) => !!v || 'You must specify a source']"
        label="Specify the report source"
        required
        @update:model-value="onOtherChange"
      />
    </v-container>
  </v-card>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  data_support_choices: {
    type: Object,
    default: () => ({})
  },
  modelValue: {
    type: Object,
    default: null
  }
});

const emit = defineEmits(["update:modelValue"]);

const comboboxChoices = computed(() => [
  ...Object.entries(props.data_support_choices || {}).map(([value, title]) => ({
    title,
    value
  })),
  { type: "divider" },
  { title: "Other...", value: "other" }
]);

const selectedSource = computed(() => {
  if (!props.modelValue) return null;
  return props.modelValue.rpt_source_type === "other"
    ? "other"
    : props.modelValue.source_key ?? null;
});

const otherDescription = computed(() =>
  props.modelValue?.rpt_source_type === "other"
    ? props.modelValue.description ?? ""
    : ""
);

function onSourceChange(value) {
  if (!value) {
    emit("update:modelValue", null);
    return;
  }
  if (value === "other") {
    emit("update:modelValue", {
      rpt_source_type: "other",
      description: ""
    });
    return;
  }
  emit("update:modelValue", {
    rpt_source_type: "standard",
    source_key: value
  });
}

function onOtherChange(value) {
  emit("update:modelValue", {
    rpt_source_type: "other",
    description: value ?? ""
  });
}
</script>
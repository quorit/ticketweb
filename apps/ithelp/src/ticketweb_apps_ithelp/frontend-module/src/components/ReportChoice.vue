<template>
  <v-card>
    <v-card-title>
      Source of report
    </v-card-title>
    <v-container>
      <v-select
        v-model="combobox_value"
        :items="combobox_choices"
        label="Select a source"
        :rules="[v => !!v || 'Source selection required']"
        variant="outlined"
      >
        <template #item="{ item, props: itemProps }">
          <v-divider v-if="item.raw.isDivider" />
          <v-list-item v-else v-bind="itemProps" />
        </template>
      </v-select>

      <v-text-field
        v-if="combobox_value === 'other'"
        v-model="other_source"
        maxlength="50"
        :counter="50"
        :rules="[v => !!v || 'You must specify a source']"
        label="Specify the report source"
        required
      />
    </v-container>
  </v-card>
</template>

<script setup>
import { computed, ref, watch } from "vue";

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

const combobox_choices = computed(() => {
  const choices = Object.entries(props.data_support_choices || {}).map(
    ([key, label]) => ({
      title: label,
      value: key
    })
  );
  choices.push({ title: "", value: "__divider__", disabled: true, isDivider: true });
  choices.push({ title: "Other...", value: "other" });
  return choices;
});

const combobox_value = ref(null);
const other_source = ref("");

function emit_value_maybe() {
  let ideal_value = null;
  if (combobox_value.value) {
    if (combobox_value.value !== "other") {
      ideal_value = {
        rpt_source_type: "standard",
        source_key: combobox_value.value
      };
    } else {
      ideal_value = {
        rpt_source_type: "other",
        description: other_source.value
      };
    }
  }
  if (JSON.stringify(ideal_value) !== JSON.stringify(props.modelValue)) {
    emit("update:modelValue", ideal_value);
  }
}

watch(combobox_value, emit_value_maybe);
watch(other_source, emit_value_maybe);

watch(
  () => props.modelValue,
  (v) => {
    if (!v && combobox_value.value) {
      combobox_value.value = null;
    } else if (v && v.rpt_source_type === "standard" && v.source_key !== combobox_value.value) {
      combobox_value.value = v.source_key;
    } else if (v && v.rpt_source_type === "other" && combobox_value.value !== "other") {
      combobox_value.value = "other";
    }
    if (v && v.rpt_source_type === "other" && v.description !== other_source.value) {
      other_source.value = v.description;
    }
  },
  { immediate: true }
);
</script>

<style scoped>
.custom_list_top {
  background-color: rgba(var(--v-theme-success), 0.12);
}
</style>
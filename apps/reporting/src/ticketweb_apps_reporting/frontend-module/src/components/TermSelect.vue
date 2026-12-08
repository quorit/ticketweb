<template>
  <v-autocomplete
    :model-value="modelValue ?? []"
    :items="termItems"
    multiple
    chips
    closable-chips
    auto-select-first
    :rules="rules"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #label>
      <h3>{{ label }}</h3>
    </template>
  </v-autocomplete>
</template>

<script setup>
import { computed } from "vue";
import { term_lookup, strm_get_prev } from "../js_extra/utils.js";

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => []
  },
  input_required: Boolean,
  term_bounds: {
    type: Object,
    required: true
  },
  label: String
});

const emit = defineEmits(["update:modelValue"]);

const termItems = computed(() => {
  const items = [];
  const { begin, end } = props.term_bounds ?? {};
  if (begin == null || end == null) {
    return items;
  }

  let term = end;
  while (term >= begin) {
    items.push({
      title: term_lookup(term),
      value: term
    });
    term = strm_get_prev(term);
  }
  return items;
});

const rules = computed(() =>
  props.input_required
    ? [
        (v) =>
          (Array.isArray(v) && v.length > 0) ||
          "You must select one or more admit terms."
      ]
    : []
);
</script>
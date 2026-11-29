<template>
  <v-combobox
    v-model="value_internal"
    :items="items_internal"
    multiple
    chips
    closable-chips
    :rules="requestedFieldsRules"
    :value-comparator="value_comparator"
  >
    <template #label>
      <b>Requested Fields.</b> (Fields not available in the drop-down can be added manually.)
    </template>
  </v-combobox>
</template>

<script setup>
import { computed, ref, watch } from "vue";

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => []
  },
  items: {
    type: Object,
    required: true
  }
});

const emit = defineEmits(["update:modelValue"]);

const items_internal = computed(() => Object.values(props.items));

const canonical_lookup = computed(() => {
  const lookup = {};
  for (const key in props.items) {
    lookup[props.items[key].toUpperCase()] = key;
  }
  return lookup;
});

const value_internal = ref([]);

const requestedFieldsRules = [
  (v_list) =>
    v_list && v_list.length > 0
      ? true
      : "You must request one or more data fields."
];

function value_comparator(a_item, b_item) {
  return String(a_item).toUpperCase() === String(b_item).toUpperCase();
}

watch(
  () => props.modelValue,
  (v) => {
    const incoming = Array.isArray(v) ? v : [];
    const ideal_value_internal = incoming.map((item) =>
      item.input_type === "from_items" ? props.items[item.key] : item.text
    );
    if (
      JSON.stringify(ideal_value_internal) !==
      JSON.stringify(value_internal.value)
    ) {
      value_internal.value = ideal_value_internal;
    }
  },
  { immediate: true, deep: true }
);

watch(
  value_internal,
  (current) => {
    const seen = new Set();
    const canonical_values = [];
    const emit_result = [];

    for (const entry of current) {
      const text = String(entry);
      const field_upper = text.toUpperCase();
      if (seen.has(field_upper)) {
        continue;
      }
      seen.add(field_upper);

      if (field_upper in canonical_lookup.value) {
        const key = canonical_lookup.value[field_upper];
        canonical_values.push(props.items[key]);
        emit_result.push({
          input_type: "from_items",
          key
        });
      } else {
        canonical_values.push(text);
        emit_result.push({
          input_type: "freehand",
          text
        });
      }
    }

    if (JSON.stringify(canonical_values) !== JSON.stringify(current)) {
      value_internal.value = canonical_values;
    }
    if (JSON.stringify(emit_result) !== JSON.stringify(props.modelValue)) {
      emit("update:modelValue", emit_result);
    }
  },
  { deep: true }
);
</script>
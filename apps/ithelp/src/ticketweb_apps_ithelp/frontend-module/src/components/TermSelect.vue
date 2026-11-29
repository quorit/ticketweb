<template>
  <v-combobox
    v-model="internal_model"
    :items="term_texts"
    multiple
    chips
    closable-chips
    :rules="rules"
    :value-comparator="(a, b) => String(a).toUpperCase() === String(b).toUpperCase()"
  >
    <template #label>
      <h3>{{ label }}</h3>
    </template>
  </v-combobox>
</template>

<script setup>
import { ref, watch } from "vue";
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

const term_reverse_lookup = {};
const term_texts = [];
const term_texts_upper = [];

let term_iterator = props.term_bounds.end;
while (term_iterator >= props.term_bounds.begin) {
  const text = term_lookup(term_iterator);
  const text_upper = text.toUpperCase();
  term_reverse_lookup[text_upper] = term_iterator;
  term_texts.push(text);
  term_texts_upper.push(text_upper);
  term_iterator = strm_get_prev(term_iterator);
}

const rules = props.input_required
  ? [
      (v_list) =>
        v_list && v_list.length > 0
          ? true
          : "You must select one or more admit terms."
    ]
  : [];

const internal_model = ref([]);

watch(
  () => props.modelValue,
  (v) => {
    const incoming = Array.isArray(v) ? v : [];
    const ideal_internal_model = incoming.map((strm) => term_lookup(strm));
    if (JSON.stringify(ideal_internal_model) !== JSON.stringify(internal_model.value)) {
      internal_model.value = ideal_internal_model;
    }
  },
  { immediate: true }
);

watch(
  internal_model,
  (current) => {
    const seen = new Set();
    const canonical_texts = [];
    const emit_result = [];

    for (const entry of current) {
      const term_upper = String(entry).toUpperCase();
      if (!term_texts_upper.includes(term_upper) || seen.has(term_upper)) {
        continue;
      }
      seen.add(term_upper);
      const ps_term = term_reverse_lookup[term_upper];
      canonical_texts.push(term_lookup(ps_term));
      emit_result.push(ps_term);
    }

    if (JSON.stringify(canonical_texts) !== JSON.stringify(current)) {
      internal_model.value = canonical_texts;
    }
    if (JSON.stringify(emit_result) !== JSON.stringify(props.modelValue)) {
      emit("update:modelValue", emit_result);
    }
  },
  { deep: true }
);
</script>
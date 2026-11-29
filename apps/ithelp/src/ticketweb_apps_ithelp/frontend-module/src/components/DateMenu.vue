<template>
  <v-menu
    v-model="dateMenu"
    :close-on-content-click="false"
    transition="scale-transition"
    persistent
    min-width="auto"
  >
    <template #activator="{ props: menuProps }">
      <v-text-field
        :model-value="dueDate"
        maxlength="50"
        :rules="rules"
        prepend-icon="mdi-calendar"
        label="Start date"
        readonly
        required
        clearable
        v-bind="menuProps"
        @click:clear="clearDate"
      />
    </template>

    <v-date-picker v-model="pickerDate" hide-header>
      <template #actions>
        <v-spacer />
        <v-btn variant="text" color="primary" @click="cancelDate">
          Cancel
        </v-btn>
        <v-btn variant="text" color="primary" @click="saveDate">
          Ok
        </v-btn>
      </template>
    </v-date-picker>
  </v-menu>
</template>

<script setup>
import { ref, watch } from "vue";

const props = defineProps({
  modelValue: {
    type: String,
    default: null
  },
  rules: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(["update:modelValue"]);

const dueDate = ref(props.modelValue);
const pickerDate = ref(parseIsoDate(props.modelValue));
const dateMenu = ref(false);

function parseIsoDate(str) {
  if (!str) return null;
  const parts = str.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function formatIsoDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

watch(
  () => props.modelValue,
  (v) => {
    if (v !== dueDate.value) {
      dueDate.value = v;
      pickerDate.value = parseIsoDate(v);
    }
  }
);

watch(dateMenu, (isOpen) => {
  if (isOpen) {
    pickerDate.value = parseIsoDate(dueDate.value);
  }
});

function saveDate() {
  const formatted = formatIsoDate(pickerDate.value);
  dueDate.value = formatted;
  if (formatted !== props.modelValue) {
    emit("update:modelValue", formatted);
  }
  dateMenu.value = false;
}

function cancelDate() {
  pickerDate.value = parseIsoDate(dueDate.value);
  dateMenu.value = false;
}

function clearDate() {
  dueDate.value = null;
  pickerDate.value = null;
  if (props.modelValue !== null) {
    emit("update:modelValue", null);
  }
}
</script>
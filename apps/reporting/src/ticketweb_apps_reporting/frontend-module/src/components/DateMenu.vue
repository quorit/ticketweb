<template>
  <div>
    <v-text-field
      ref="textFieldRef"
      :model-value="dueDate"
      maxlength="50"
      :rules="rules"
      validate-on="submit"
      prepend-icon="mdi-calendar"
      label="Date due"
      readonly
      required
      clearable
      @update:focused="onFocusChange"
      @click:clear="clearDate"
    />

    <v-menu
      v-model="dateMenu"
      :activator="textFieldRef"
      :close-on-content-click="false"
      transition="scale-transition"
      persistent
      min-width="auto"
    >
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
  </div>
</template>

<script setup>
import { nextTick, ref, watch } from "vue";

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

const textFieldRef = ref(null);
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

function onFocusChange(isFocused) {
  if (!isFocused && !dateMenu.value) {
    textFieldRef.value?.validate();
  }
}

async function saveDate() {
  const formatted = formatIsoDate(pickerDate.value);
  dueDate.value = formatted;
  if (formatted !== props.modelValue) {
    emit("update:modelValue", formatted);
  }
  dateMenu.value = false;
  await nextTick();
  await textFieldRef.value?.validate();
}

async function cancelDate() {
  pickerDate.value = parseIsoDate(dueDate.value);
  dateMenu.value = false;
  await nextTick();
  await textFieldRef.value?.validate();
}

async function clearDate() {
  dueDate.value = null;
  pickerDate.value = null;
  if (props.modelValue !== null) {
    emit("update:modelValue", null);
  }
  await nextTick();
  await textFieldRef.value?.validate();
}
</script>
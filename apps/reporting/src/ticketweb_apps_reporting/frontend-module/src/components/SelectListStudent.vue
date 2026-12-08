<template>
  <v-container>
    <v-row>
      <v-col cols="6">
        <v-list>
          <v-list-item class="custom_list_top">
            <template #prepend>
              <v-list-item-action start>
                <v-checkbox-btn
                  color="primary"
                  :model-value="all_selected"
                  :indeterminate="some_selected"
                  @update:model-value="toggle_all"
                />
              </v-list-item-action>
            </template>

            <v-list-item-title>{{ heading }}</v-list-item-title>
          </v-list-item>

          <v-list-item
            v-for="item in list_vals_keys"
            :key="item"
            rounded="e-xl"
            :active="selected_keys.includes(item)"
            @click="toggle_item(item)"
          >
            <template #prepend>
              <v-list-item-action start>
                <v-checkbox-btn
                  color="primary"
                  :model-value="selected_keys.includes(item)"
                  readonly
                  tabindex="-1"
                  @update:model-value="() => {}"
                  @click.prevent
                />
              </v-list-item-action>
            </template>

            <v-list-item-subtitle>
              {{ list_vals[item].longhand }}
            </v-list-item-subtitle>
          </v-list-item>
        </v-list>
      </v-col>

      <v-col cols="6">
        <v-card
          v-for="prog in selected_extended_progs"
          :key="prog"
          class="mx-auto mb-3"
        >
          <v-toolbar color="light-blue-lighten-2">
            <v-toolbar-title class="text-h6">
              {{ list_vals[prog].extension.heading }}
            </v-toolbar-title>
          </v-toolbar>

          <v-container>
            <v-radio-group
              v-if="list_vals[prog].extension.extension_type === 'some_all'"
              :model-value="getExtensionMode(prog)"
              @update:model-value="(mode) => setExtensionMode(prog, mode)"
            >
              <v-radio label="Select all" :value="1" />
              <v-radio label="Choose a subset" :value="2" />
            </v-radio-group>

            <v-combobox
              v-if="
                list_vals[prog].extension.extension_type === 'some' ||
                (list_vals[prog].extension.extension_type === 'some_all' &&
                  getExtensionMode(prog) === 2)
              "
              :ref="(el) => setComboboxRef(prog, el)"
              :model-value="getExtensionSelection(prog)"
              multiple
              chips
              closable-chips
              :rules="combobox_rules"
              @update:model-value="(val) => setExtensionSelection(prog, val)"
            >
              <template #label>
                Enter items here.
              </template>
            </v-combobox>
          </v-container>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { computed, markRaw, ref, watch } from "vue";

const props = defineProps({
  heading: String,
  list_vals: {
    type: Object,
    required: true
  },
  modelValue: {
    type: Object,
    default: () => ({})
  }
});

const emit = defineEmits(["update:modelValue", "update:hasError"]);

const currentValue = computed(() => props.modelValue || {});
const list_vals_keys = computed(() => Object.keys(props.list_vals));

const selected_keys = computed(() =>
  Object.keys(currentValue.value).filter((key) =>
    list_vals_keys.value.includes(key)
  )
);

const all_selected = computed(
  () =>
    list_vals_keys.value.length > 0 &&
    selected_keys.value.length === list_vals_keys.value.length
);

const some_selected = computed(
  () =>
    selected_keys.value.length > 0 &&
    selected_keys.value.length < list_vals_keys.value.length
);

const selected_extended_progs = computed(() =>
  selected_keys.value.filter((prog) => props.list_vals[prog]?.extension)
);

const combobox_rules = [
  (v) =>
    (Array.isArray(v) && v.length > 0) || "You must specify one or more items"
];

const comboboxRefs = ref({});

function setComboboxRef(prog, el) {
  if (el) {
    const raw = markRaw(el);
    if (comboboxRefs.value[prog] !== raw) {
      comboboxRefs.value[prog] = raw;
    }
  } else if (prog in comboboxRefs.value) {
    delete comboboxRefs.value[prog];
  }
}

const hasValidationError = computed(() =>
  Object.values(comboboxRefs.value).some((el) => el?.errorMessages?.length > 0)
);

watch(hasValidationError, (hasError) => {
  emit("update:hasError", hasError);
});

function defaultValueFor(prog) {
  const ext = props.list_vals[prog]?.extension;
  return ext?.extension_type === "some_all" ? true : [];
}

function getExtensionMode(prog) {
  return currentValue.value[prog] === true ? 1 : 2;
}

function getExtensionSelection(prog) {
  const val = currentValue.value[prog];
  return Array.isArray(val) ? val : [];
}

function toggle_item(key) {
  const next = { ...currentValue.value };
  if (key in next) {
    delete next[key];
  } else {
    next[key] = defaultValueFor(key);
  }
  emit("update:modelValue", next);
}

function toggle_all() {
  if (all_selected.value) {
    emit("update:modelValue", {});
    return;
  }
  const next = {};
  for (const key of list_vals_keys.value) {
    next[key] =
      key in currentValue.value
        ? currentValue.value[key]
        : defaultValueFor(key);
  }
  emit("update:modelValue", next);
}

function setExtensionMode(prog, mode) {
  emit("update:modelValue", {
    ...currentValue.value,
    [prog]: mode === 1 ? true : []
  });
}

function setExtensionSelection(prog, selection) {
  emit("update:modelValue", {
    ...currentValue.value,
    [prog]: Array.isArray(selection) ? [...selection] : []
  });
}
</script>

<style scoped>
.custom_list_top {
  background-color: rgba(var(--v-theme-success), 0.12);
}
</style>
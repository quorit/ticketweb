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
              v-model="extension_choices[prog].extension_all_some"
            >
              <v-radio label="Select all" :value="1" />
              <v-radio label="Choose a subset" :value="2" />
            </v-radio-group>

            <v-combobox
              v-if="
                list_vals[prog].extension.extension_type === 'some' ||
                (list_vals[prog].extension.extension_type === 'some_all' &&
                  extension_choices[prog].extension_all_some === 2)
              "
              v-model="extension_choices[prog].extension_selection"
              multiple
              chips
              closable-chips
              :rules="combobox_rules"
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
import { computed, ref, watch } from "vue";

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

const emit = defineEmits(["update:modelValue", "errordetected"]);

const list_vals_keys = computed(() => Object.keys(props.list_vals));

const combobox_rules = [
  (v) => {
    if (!v || v.length === 0) {
      emit("errordetected");
      return "You must specify one or more items";
    }
    return true;
  }
];

function get_ideal_extension_choices(val) {
  const source = val || {};
  const choices = {};

  for (const prog in props.list_vals) {
    const extension_data = props.list_vals[prog].extension;
    if (extension_data) {
      choices[prog] = {
        extension_selection:
          prog in source && Array.isArray(source[prog]) ? [...source[prog]] : []
      };
      if (extension_data.extension_type === "some_all") {
        choices[prog].extension_all_some =
          prog in source && source[prog] !== true ? 2 : 1;
      }
    }
  }

  return choices;
}

const selected_keys = ref([]);
const extension_choices = ref(get_ideal_extension_choices(props.modelValue));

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

function emit_new_value_maybe() {
  const ideal_value = {};

  for (const prog of selected_keys.value) {
    const list_val = props.list_vals[prog];
    let extension = [];

    if (list_val.extension) {
      const choices = extension_choices.value[prog];
      if (
        list_val.extension.extension_type === "some_all" &&
        choices.extension_all_some === 1
      ) {
        extension = true;
      } else if (
        list_val.extension.extension_type === "some" ||
        (list_val.extension.extension_type === "some_all" &&
          choices.extension_all_some === 2)
      ) {
        extension = [...choices.extension_selection];
      }
    }

    ideal_value[prog] = extension;
  }

  if (JSON.stringify(ideal_value) !== JSON.stringify(props.modelValue)) {
    emit("update:modelValue", ideal_value);
  }
}

watch(
  () => props.modelValue,
  (v) => {
    const source = v || {};
    const ideal_selected = Object.keys(source).filter((key) =>
      list_vals_keys.value.includes(key)
    );
    if (JSON.stringify(ideal_selected) !== JSON.stringify(selected_keys.value)) {
      selected_keys.value = ideal_selected;
    }

    const ideal_choices = get_ideal_extension_choices(source);
    if (
      JSON.stringify(ideal_choices) !== JSON.stringify(extension_choices.value)
    ) {
      extension_choices.value = ideal_choices;
    }
  },
  { immediate: true, deep: true }
);

watch(extension_choices, emit_new_value_maybe, { deep: true });

function toggle_item(key) {
  const idx = selected_keys.value.indexOf(key);
  if (idx !== -1) {
    selected_keys.value.splice(idx, 1);
  } else {
    selected_keys.value.push(key);
  }
  emit_new_value_maybe();
}

function toggle_all() {
  if (all_selected.value) {
    selected_keys.value = [];
  } else {
    selected_keys.value = [...list_vals_keys.value];
  }
  emit_new_value_maybe();
}
</script>

<style scoped>
.custom_list_top {
  background-color: rgba(var(--v-theme-success), 0.12);
}
</style>
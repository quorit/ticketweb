<template>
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

      <v-list-item-title>
        {{ list_data.heading + (hdr_extra ? " (if applicable)" : "") }}
      </v-list-item-title>
    </v-list-item>

    <v-list-item
      v-for="item in list_keys"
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

      <v-list-item-subtitle>{{ list_vals[item] }}</v-list-item-subtitle>
    </v-list-item>
  </v-list>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  list_data: {
    type: Object,
    required: true
  },
  modelValue: {
    type: Array,
    default: () => []
  },
  hdr_extra: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(["update:modelValue"]);

const list_vals = computed(() => props.list_data?.items ?? {});
const list_keys = computed(() => Object.keys(list_vals.value));

const selected_keys = computed(() =>
  Array.isArray(props.modelValue)
    ? props.modelValue.filter((key) => list_keys.value.includes(key))
    : []
);

const all_selected = computed(
  () =>
    list_keys.value.length > 0 &&
    selected_keys.value.length === list_keys.value.length
);

const some_selected = computed(
  () =>
    selected_keys.value.length > 0 &&
    selected_keys.value.length < list_keys.value.length
);

function toggle_item(key) {
  const next = selected_keys.value.includes(key)
    ? selected_keys.value.filter((k) => k !== key)
    : [...selected_keys.value, key];
  emit("update:modelValue", next);
}

function toggle_all() {
  emit("update:modelValue", all_selected.value ? [] : [...list_keys.value]);
}
</script>

<style scoped>
.custom_list_top {
  background-color: rgba(var(--v-theme-success), 0.12);
}
</style>
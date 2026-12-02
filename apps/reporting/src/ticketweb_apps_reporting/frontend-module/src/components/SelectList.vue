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
import { computed, ref, watch } from "vue";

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

const selected_keys = ref([]);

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

function emit_if_changed() {
  if (JSON.stringify(selected_keys.value) !== JSON.stringify(props.modelValue)) {
    emit("update:modelValue", [...selected_keys.value]);
  }
}

watch(
  () => props.modelValue,
  (v) => {
    const incoming = Array.isArray(v)
      ? v.filter((key) => list_keys.value.includes(key))
      : [];
    if (JSON.stringify(incoming) !== JSON.stringify(selected_keys.value)) {
      selected_keys.value = [...incoming];
    }
  },
  { immediate: true, deep: true }
);

function toggle_item(key) {
  const idx = selected_keys.value.indexOf(key);
  if (idx !== -1) {
    selected_keys.value.splice(idx, 1);
  } else {
    selected_keys.value.push(key);
  }
  emit_if_changed();
}

function toggle_all() {
  if (all_selected.value) {
    selected_keys.value = [];
  } else {
    selected_keys.value = [...list_keys.value];
  }
  emit_if_changed();
}
</script>

<style scoped>
.custom_list_top {
  background-color: rgba(var(--v-theme-success), 0.12);
}
</style>
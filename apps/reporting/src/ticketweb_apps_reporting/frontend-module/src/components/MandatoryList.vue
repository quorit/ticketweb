<template>
  <v-list>
    <v-list-item class="custom_list_top">
      <template #prepend>
        <v-list-item-action start>
          <v-tooltip location="bottom">
            <template #activator="{ props: tooltipProps }">
              <v-btn
                color="primary"
                icon
                variant="text"
                v-bind="tooltipProps"
                @click="select_all"
              >
                <v-icon>mdi-check</v-icon>
              </v-btn>
            </template>
            <span>Select all items</span>
          </v-tooltip>
        </v-list-item-action>
      </template>

      <v-list-item-title>{{ heading }}</v-list-item-title>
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
  }
});

const emit = defineEmits(["update:modelValue"]);

const heading = computed(() => props.list_data?.heading ?? "");
const list_vals = computed(() => props.list_data?.items ?? {});
const list_keys = computed(() => Object.keys(list_vals.value));

const selected_keys = ref([]);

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

    if (incoming.length === 0 && list_keys.value.length > 0) {
      selected_keys.value = [list_keys.value[0]];
      emit_if_changed();
      return;
    }

    if (JSON.stringify(incoming) !== JSON.stringify(selected_keys.value)) {
      selected_keys.value = [...incoming];
    }
  },
  { immediate: true, deep: true }
);

function toggle_item(key) {
  if (selected_keys.value.includes(key)) {
    if (selected_keys.value.length <= 1) {
      return;
    }
    selected_keys.value = selected_keys.value.filter((k) => k !== key);
  } else {
    selected_keys.value = [...selected_keys.value, key];
  }
  emit_if_changed();
}

function select_all() {
  selected_keys.value = [...list_keys.value];
  emit_if_changed();
}
</script>

<style scoped>
.custom_list_top {
  background-color: rgba(var(--v-theme-success), 0.12);
}
</style>
<template>
  <v-file-input
    v-model="files"
    color="deep-purple-accent-4"
    counter
    label="Attachments"
    multiple
    placeholder="Select your files"
    prepend-icon="mdi-paperclip"
    variant="outlined"
    :show-size="1000"
    :rules="fileRules"
    @update:model-value="change_event"
    @click:clear="clear_event"
  >
    <template #selection="{ fileNames }">
      <template v-for="(fileName, index) in fileNames" :key="fileName">
        <v-chip
          v-if="index < 2"
          color="deep-purple-accent-4"
          variant="flat"
          label
          size="small"
          class="me-2"
        >
          {{ fileName }}
        </v-chip>

        <span
          v-else-if="index === 2"
          class="text-overline text-grey-darken-3 mx-2"
        >
          +{{ fileNames.length - 2 }} File(s)
        </span>
      </template>
    </template>
  </v-file-input>
</template>

<script setup>
import { ref, watch } from "vue";

const config_data = JSON.parse(import.meta.env.VUE_APP_CONFIG_DATA);
const max_file_count = config_data.attachments.max_attach_count || 5;
const max_upload = config_data.attachments.max_upload_size_mb || 6;
const max_upload_bytes = max_upload * 1000000;

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(["update:modelValue"]);

const files = ref(props.modelValue.slice());
let old_files = props.modelValue.slice();
let clear_happened = false;

const fileRules = [
  (v) => {
    const list = Array.isArray(v) ? v : v ? [v] : [];
    return (
      list.length <= max_file_count ||
      `No more than ${max_file_count} attachments permitted`
    );
  },
  (v) => {
    const list = Array.isArray(v) ? v : v ? [v] : [];
    let total_file_size = 0;
    for (const f of list) {
      const f_size = f.size;
      if (f_size === 0) {
        return "Files uploaded cannot be empty";
      }
      total_file_size += f_size;
      if (total_file_size > max_upload_bytes) {
        return `Total file upload should not exceed ${max_upload} MB`;
      }
    }
    return true;
  }
];

function change_event(newFiles) {
  const list = Array.isArray(newFiles) ? newFiles : newFiles ? [newFiles] : [];
  if (!clear_happened && list.length === 0 && old_files.length > 0) {
    files.value = old_files.slice();
  } else {
    files.value = list;
  }
  clear_happened = false;
  old_files = files.value.slice();
}

function clear_event() {
  clear_happened = true;
}

watch(files, (val) => {
  const list = Array.isArray(val) ? val : val ? [val] : [];
  old_files = list.slice();
  emit("update:modelValue", list.slice());
});

watch(
  () => props.modelValue,
  (val) => {
    const incoming = Array.isArray(val) ? val : [];
    if (files.value.length !== incoming.length) {
      files.value = incoming.slice();
      old_files = incoming.slice();
    }
  }
);
</script>
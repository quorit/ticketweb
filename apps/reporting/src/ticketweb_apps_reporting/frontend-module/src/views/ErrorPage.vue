<template>
  <v-container>
    <div class="text-center">
      <v-icon size="x-large" color="red">
        mdi-alert
      </v-icon>
    </div>
    <ErrorDiv :error_obj="error_obj" />
  </v-container>
</template>

<script setup>
import { computed } from "vue";
import rt_network from "rt_network";
import authsystem_network from "authsystem_network";
import ErrorDiv from "../components/ErrorDiv.vue";

const props = defineProps({
  error_type: String,
  status_code: [String, Number]
});

const error_obj = computed(() => {
  if (props.error_type === "SessionAuthenticationError") {
    return new authsystem_network.SessionAuthenticationError("");
  } else if (props.error_type === "AuthSystemHTTPResponseError") {
    return new authsystem_network.HTTPResponseError(
      parseInt(props.status_code, 10),
      ""
    );
  } else if (props.error_type === "AuthSystemConnectionError") {
    return new authsystem_network.ConnectionError("");
  } else if (props.error_type === "RT_HTTPResponseError") {
    return new rt_network.HTTPResponseError(
      parseInt(props.status_code, 10),
      ""
    );
  } else if (props.error_type === "RT_ConnectionError") {
    return new rt_network.ConnectionError("");
  } else {
    return new Error("");
  }
});
</script>


<!-- Add "scoped" attribute to limit CSS to this component only -->

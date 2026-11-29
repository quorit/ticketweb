import { ref } from "vue";
import { defineStore } from "pinia";
import * as rt_network from "rt_network";

const config_data = JSON.parse(import.meta.env.VUE_APP_CONFIG_DATA);
const shared_data_path = config_data.ticketweb_path_root + "apps/ithelp/shared-data/";

export const useAppStore = defineStore("app", () => {
  const init_data = ref(null);
  const user_data = ref(null);

  function set_user_data(data) {
    user_data.value = data;
  }

  async function fetch_init_data() {
    init_data.value = await rt_network.fetch_init_data(shared_data_path);
    return true;
  }

  return {
    init_data,
    user_data,
    set_user_data,
    fetch_init_data
  };
});
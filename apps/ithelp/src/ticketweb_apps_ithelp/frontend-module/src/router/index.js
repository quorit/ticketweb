import { createRouter, createWebHistory } from "vue-router";
import authsystem_network from "authsystem_network";
import OnboardingForm from "../views/Onboarding.vue";
import HomeView from "../views/HomeView.vue";
import ErrorPage from "../views/ErrorPage.vue";
import { get_error_params } from "../js_extra/web_project_error.js";
import { useAppStore } from "../store";

const routes = [
  {
    path: "/forms/:type(onboarding)",
    component: OnboardingForm,
    name: "onboarding_form"
  },
  {
    path: "/error/:error_type/:status_code?",
    component: ErrorPage,
    name: "error_page",
    props: true
  },
  {
    path: "/:pathMatch(.*)*",
    component: HomeView,
    name: "home"
  }
];

function scrollBehavior(to, from, savedPosition) {
  if (savedPosition) {
    return savedPosition;
  }
  return { left: 0, top: 0 };
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior
});

const config_data = JSON.parse(import.meta.env.VUE_APP_CONFIG_DATA);
const authsystem_path = config_data.ticketweb_path_root + "authsystem-server/";
const protected_routes = new Set(["onboarding_form"]);

router.beforeEach(async (to) => {
  if (!protected_routes.has(to.name)) {
    return;
  }

  const store = useAppStore();
  const routePath = to.path.startsWith("/") ? to.path.substring(1) : to.path;
  const redirect_uri = window.location.origin + import.meta.env.BASE_URL + routePath;

  try {
    const json_data = await authsystem_network.ensure_session({
      authsystem_path,
      app_name: "ithelp",
      login_portal_info: config_data.login_portal_info,
      redirect_uri,
      query: to.query
    });

    if (!json_data) {
      return false;
    }

    store.set_user_data(json_data.user_data);
  } catch (e) {
    console.log("Failed to acquire app token with error: " + e);
    return {
      name: "error_page",
      params: get_error_params(e)
    };
  }
});

export default router;
import { createRouter, createWebHistory } from "vue-router";
import authsystem_network from "authsystem_network";
import TicketInfo from "../views/TicketInfo.vue";
import ReportingForm from "../views/Reporting.vue";
import RptSupport from "../views/RptSupport.vue";
import ErrorPage from "../views/ErrorPage.vue";
import HomeView from "../views/HomeView.vue";
import { get_error_params } from "../js_extra/web_project_error.js";
import { useAppStore } from "../store";

const routes = [
  {
    path: "/ticket_info/:id",
    component: TicketInfo,
    name: "ticket_info",
    props: (route) => ({
      id: route.params.id
    })
  },
  {
    path: "/forms/:type(admissions|student)",
    component: ReportingForm,
    name: "reporting_request_forms"
  },
  {
    path: "/forms/:type(rptsupport)",
    component: RptSupport,
    name: "reporting_support_form"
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

function generateRandomSequence(length = 43) {
  const charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
  let seq = "";
  const randomValues = new Uint32Array(length);
  window.crypto.getRandomValues(randomValues);

  for (let i = 0; i < length; i++) {
    seq += charset[randomValues[i] % charset.length];
  }
  return seq;
}

async function generateCodeChallenge(verifier) {
  const encoder = new TextEncoder();
  const data = encoder.encode(verifier);
  const digest = await window.crypto.subtle.digest("SHA-256", data);
  const base64String = btoa(String.fromCharCode(...new Uint8Array(digest)));

  return base64String
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

const config_data = JSON.parse(import.meta.env.VUE_APP_CONFIG_DATA);

class StateMismatchError extends Error {
  constructor(state, returned_state) {
    const message = `Url query state ${returned_state} doesn't match stored state ${state}. `;
    super(message);
  }
}

router.beforeEach(async (to) => {
  const store = useAppStore();
  const authsystem_path = config_data.ticketweb_path_root + "authsystem-server/";
  const portal_type = config_data.login_portal_info.portal_type;
  const login_portal_info = config_data.login_portal_info.data;

  const routePath = to.path.startsWith("/") ? to.path.substring(1) : to.path;
  const redirect_uri = window.location.origin + import.meta.env.BASE_URL + routePath;

  async function next_login() {
    let login_url;

    if (portal_type === "ticketweb") {
      const server_root = login_portal_info.server_root;
      const params = new URLSearchParams({
        redirect_uri
      });
      login_url = `${server_root}?${params.toString()}`;
    } else {
      const verifier = generateRandomSequence();
      const state = generateRandomSequence();
      sessionStorage.setItem("oauth_state", state);
      sessionStorage.setItem("pkce_verifier", verifier);
      const challenge = await generateCodeChallenge(verifier);
      const client_id = login_portal_info.client_id;
      const tenant_id = login_portal_info.tenant_id;
      const params = new URLSearchParams({
        client_id,
        response_type: "code",
        redirect_uri,
        scope: "openid profile email User.Read",
        response_mode: "query",
        code_challenge: challenge,
        code_challenge_method: "S256",
        state,
        prompt: "login"
      });
      login_url = `https://login.microsoftonline.com/${tenant_id}/oauth2/v2.0/authorize?${params.toString()}`;
    }

    window.location.replace(login_url);
  }

  if (to.name === "reporting_request_forms" || to.name === "reporting_support_form") {
    try {
      let id_token = null;
      if (portal_type === "ticketweb") {
        id_token = to.query["id_token"];
      } else {
        const code = to.query["code"];
        const state = window.sessionStorage.getItem("oauth_state");
        const returned_state = to.query["state"];
        const verifier = window.sessionStorage.getItem("pkce_verifier");
        try {
          if (code && state && returned_state && verifier) {
            const lastCode = window.sessionStorage.getItem("last_consumed_code");
            if (code === lastCode) {
              console.log("Blocking re-consumption of code:", code);
            } else {
              try {
                if (state !== returned_state) {
                  console.warn(
                    "State mismatch in OAuth flow. Potential CSRF attack. Expected:",
                    state,
                    "Received:",
                    returned_state
                  );
                  throw new StateMismatchError(state, returned_state);
                }
                const tenant_id = login_portal_info.tenant_id;
                const client_id = login_portal_info.client_id;
                id_token = await authsystem_network.getIdToken_ms(
                  code,
                  redirect_uri,
                  client_id,
                  tenant_id,
                  verifier
                );
              } finally {
                window.sessionStorage.setItem("last_consumed_code", code);
              }
            }
          }
        } finally {
          window.sessionStorage.removeItem("pkce_verifier");
          window.sessionStorage.removeItem("oauth_state");
        }
      }

      const json_data = id_token
        ? await authsystem_network.get_app_token(authsystem_path, "reporting", id_token)
        : await authsystem_network.get_app_token(authsystem_path, "reporting");

      store.set_user_data(json_data.user_data);
    } catch (e) {
      if (
        e instanceof authsystem_network.SessionAuthenticationError ||
        e instanceof StateMismatchError
      ) {
        await next_login();
        return false;
      } else {
        console.log("Failed to acquire app token with error: " + e);
        return {
          name: "error_page",
          params: get_error_params(e)
        };
      }
    }
  }
});

export default router;
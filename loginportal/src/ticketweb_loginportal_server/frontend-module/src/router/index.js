import { createRouter, createWebHistory } from "vue-router";
import LoginForm from "../views/Login.vue";

const routes = [
  {
    path: "/",
    component: LoginForm,
    name: "login"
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

export default router;
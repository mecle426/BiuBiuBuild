import { createRouter, createWebHistory } from "vue-router";
import HomeView from "../views/HomeView.vue";
import WorkspaceView from "../views/WorkspaceView.vue";
import ShareView from "../views/ShareView.vue";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", name: "home", component: HomeView },
    { path: "/p/:id", name: "workspace", component: WorkspaceView },
    { path: "/share/:shareId", name: "share", component: ShareView },
  ],
});

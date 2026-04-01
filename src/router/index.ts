import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import Home from '../views/Home.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: Home,
    children: [
      {
        path: '',
        name: 'ArticleList',
        component: () => import('../views/ArticleList.vue'),
      },
      {
        path: 'editor/:id',
        name: 'Editor',
        component: () => import('../views/Editor.vue'),
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router

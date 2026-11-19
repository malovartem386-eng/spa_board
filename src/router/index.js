import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/HomeView.vue') // Заглушка
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue') // Будет страница входа
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/RegisterView.vue') // Будет страница регистрации
    },
    {
      path: '/boards',
      name: 'boards',
      component: () => import('../views/BoardsView.vue') // Список досок
    },
    {
      path: '/board/:hash',
      name: 'board',
      component: () => import('../views/BoardView.vue') // Сама доска
    }
  ]
})

export default router
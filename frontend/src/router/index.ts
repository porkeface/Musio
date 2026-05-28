import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: () => import('@/pages/Dashboard.vue'),
    },
    {
      path: '/songs',
      component: () => import('@/pages/Songs.vue'),
    },
    {
      path: '/liked',
      component: () => import('@/pages/Liked.vue'),
    },
    {
      path: '/playlists',
      component: () => import('@/pages/Playlists.vue'),
    },
    {
      path: '/playlists/:id',
      component: () => import('@/pages/PlaylistDetail.vue'),
    },
    {
      path: '/search',
      component: () => import('@/pages/Search.vue'),
    },
    {
      path: '/download',
      component: () => import('@/pages/Download.vue'),
    },
    {
      path: '/admin',
      component: () => import('@/pages/Admin.vue'),
    },
    {
      path: '/profile',
      component: () => import('@/pages/Profile.vue'),
    },
    {
      path: '/fm',
      component: () => import('@/pages/FM.vue'),
    },
    {
      path: '/play',
      name: 'PlaySong',
      component: () => import('@/pages/PlaySong.vue'),
      meta: { hideSidebar: true },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
})

export default router

import { createRouter, createWebHashHistory } from 'vue-router';
import PlaceholderView from './views/PlaceholderView.vue';
import LegalView from './views/LegalView.vue';
import NotFoundView from './views/NotFoundView.vue';

export default createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/dashboard' },
    { path: '/dashboard', component: PlaceholderView, meta: { title: 'nav.dashboard' } },
    { path: '/purchases', component: PlaceholderView, meta: { title: 'nav.purchases' } },
    { path: '/purchases/new', component: PlaceholderView, meta: { title: 'purchase.new' } },
    { path: '/suppliers', component: PlaceholderView, meta: { title: 'nav.suppliers' } },
    { path: '/terms', component: LegalView, meta: { title: 'legal.terms' } },
    { path: '/privacy', component: LegalView, meta: { title: 'legal.privacy' } },
    { path: '/:pathMatch(.*)*', component: NotFoundView, meta: { title: 'common.notFound' } },
  ],
  scrollBehavior: () => ({ top: 0 }),
});

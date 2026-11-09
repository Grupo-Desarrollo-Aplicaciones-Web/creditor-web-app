import { createRouter, createWebHashHistory } from 'vue-router';
import FinanceWorkspace from './finance/FinanceWorkspace.vue';
import FinanceNotFound from './finance/FinanceNotFound.vue';
import LegalView from './views/LegalView.vue';
import { navigation } from './finance/copy.js';
import ConnectedLayout from './connected/ConnectedLayout.vue';
import { connected, user } from './contexts/identity/application/session.js';

const connectedRoutes = connected ? [{
  path: '/workspace',
  component: ConnectedLayout,
  meta: { connected: true },
  children: [
    { path: '', component: () => import('./contexts/accounts-payable/presentation/ConnectedPayablesView.vue'), meta: { requiresSession: true } },
    { path: 'treasury', component: () => import('./contexts/treasury/presentation/TreasuryView.vue'), meta: { requiresSession: true } },
    { path: 'sign-in', component: () => import('./contexts/identity/presentation/SignInView.vue') },
    { path: 'terms', component: () => import('./connected/ConnectedLegal.vue') },
    { path: 'privacy', component: () => import('./connected/ConnectedLegal.vue') },
  ],
}] : [];

const router=createRouter({history:createWebHashHistory(),routes:[
  ...connectedRoutes, {path:'/',redirect:connected ? '/workspace' : '/finance/overview'}, {path:'/finance',redirect:'/finance/overview'},
  {path:'/finance/:section',component:FinanceWorkspace},
  {path:'/dashboard',redirect:'/finance/overview'},
  {path:'/purchases/new',redirect:'/finance/obligations?new=obligation'},
  {path:'/purchases/:pathMatch(.*)*',redirect:'/finance/obligations'},
  {path:'/suppliers',redirect:'/finance/funds'},
  {path:'/terms',component:LegalView},{path:'/privacy',component:LegalView},
  {path:'/:pathMatch(.*)*',component:FinanceNotFound},
],scrollBehavior:()=>({top:0})});
router.beforeEach(to => {
  if (to.meta.requiresSession && !user.value) return '/workspace/sign-in';
  if (to.path === '/workspace/sign-in' && user.value) return '/workspace';
  return true;
});
router.beforeEach(to=>to.params.section&&!navigation.some(n=>n[0]===to.params.section)?'/not-found':true);
export default router;

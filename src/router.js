import { createRouter, createWebHashHistory } from 'vue-router';
import FinanceWorkspace from './finance/FinanceWorkspace.vue';
import FinanceNotFound from './finance/FinanceNotFound.vue';
import LegalView from './views/LegalView.vue';
import { navigation } from './finance/copy.js';
import { connected, user } from './contexts/identity/application/session.js';

const treasuryView = () => import('./contexts/treasury/presentation/TreasuryView.vue');
const connectedRoutes = connected ? [{
  path: '/workspace',
  meta: { connected: true },
  children: [
    { path: '', component: () => import('./connected/ConnectedOverview.vue'), meta: { requiresSession: true, financeSection: 'overview' } },
    { path: 'loans', component: () => import('./contexts/loans/presentation/ConnectedLoansView.vue'), meta: { requiresSession: true, financeSection: 'credits' } },
    { path: 'payables', component: () => import('./contexts/accounts-payable/presentation/ConnectedPayablesView.vue'), meta: { requiresSession: true, financeSection: 'obligations' } },
    { path: 'treasury', component: treasuryView, props: { section: 'money' }, meta: { requiresSession: true, financeSection: 'movements' } },
    { path: 'business', component: treasuryView, props: { section: 'business' }, meta: { requiresSession: true, financeSection: 'projects' } },
    { path: 'reports', component: () => import('./contexts/reporting/presentation/ConnectedReportsView.vue'), meta: { requiresSession: true, financeSection: 'reports' } },
    { path: 'sign-in', name: 'sign-in', component: () => import('./contexts/identity/presentation/SignInView.vue') },
    { path: 'terms', component: () => import('./connected/ConnectedLegal.vue') },
    { path: 'privacy', component: () => import('./connected/ConnectedLegal.vue') },
  ],
}] : [];

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    ...connectedRoutes,
    { path: '/', redirect: () => connected && user.value ? '/workspace' : '/finance/overview' },
    { path: '/finance', redirect: '/finance/overview' },
    { path: '/finance/:section', component: FinanceWorkspace },
    { path: '/dashboard', redirect: '/finance/overview' },
    { path: '/purchases/new', redirect: '/finance/obligations?new=obligation' },
    { path: '/purchases/:pathMatch(.*)*', redirect: '/finance/obligations' },
    { path: '/suppliers', redirect: '/finance/funds' },
    { path: '/terms', component: LegalView },
    { path: '/privacy', component: LegalView },
    { path: '/:pathMatch(.*)*', component: FinanceNotFound },
  ],
  scrollBehavior: () => ({ top: 0 }),
});

router.beforeEach(to => {
  if (to.meta.requiresSession && !user.value) return '/workspace/sign-in';
  if (to.name === 'sign-in' && user.value) return '/workspace';
  if (to.params.section && !navigation.some(item => item[0] === to.params.section)) return '/not-found';
  return true;
});
export default router;

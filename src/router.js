import { createRouter, createWebHashHistory } from 'vue-router';
import FinanceWorkspace from './finance/FinanceWorkspace.vue';
import FinanceNotFound from './finance/FinanceNotFound.vue';
import LegalView from './views/LegalView.vue';
import { navigation } from './finance/copy.js';
const router=createRouter({history:createWebHashHistory(),routes:[
  {path:'/',redirect:'/finance/overview'}, {path:'/finance',redirect:'/finance/overview'},
  {path:'/finance/:section',component:FinanceWorkspace},
  {path:'/dashboard',redirect:'/finance/overview'},
  {path:'/purchases/new',redirect:'/finance/obligations?new=obligation'},
  {path:'/purchases/:pathMatch(.*)*',redirect:'/finance/obligations'},
  {path:'/suppliers',redirect:'/finance/funds'},
  {path:'/terms',component:LegalView},{path:'/privacy',component:LegalView},
  {path:'/:pathMatch(.*)*',component:FinanceNotFound},
],scrollBehavior:()=>({top:0})});
router.beforeEach(to=>to.params.section&&!navigation.some(n=>n[0]===to.params.section)?'/not-found':true);
export default router;

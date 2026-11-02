<script setup>
import { computed, reactive, ref, watch, nextTick } from 'vue';
import Dialog from 'primevue/dialog';
import Button from 'primevue/button';
import { useFinance } from './store.js';
import { tr, kindLabel, errorMessage } from './copy.js';
import { remaining, loanSchedule, cents, accountBalance, ownerBalance } from './domain.js';
import { today, shift } from './seed.js';
import { formatMoney } from '../i18n/index.js';

const props = defineProps({ action: String, record: Object });
const emit = defineEmits(['close']);
const { state, perform, reset } = useFinance();
const form = reactive({}); const error = ref(null); const errorBox = ref(null); const requestId = ref('');
const data = computed(() => state.data);
const partyOptions = computed(() => (data.value?.parties || []).map(p => [p.id, p.name]));
const projectOptions = computed(() => [['', tr('Sin proyecto','No project')], ...(data.value?.projects || []).map(p => [p.id, p.name])]);
const accountOptions = computed(() => (data.value?.accounts || []).filter(a => props.action !== 'settle' || a.currency === props.record?.currency).map(a => [a.id, a.name + ' · ' + a.currency]));
const field = (key, es, en, type = 'text', options, required = true) => ({ key, label: tr(es, en), type, options, required });
const titles = computed(() => ({ account: tr('Nueva cuenta de demo','New demo account'), party: tr('Nueva persona o empresa','New person or company'), project: tr('Nuevo proyecto','New project'), movement: tr('Registrar movimiento','Record movement'), allocate: tr('Distribuir el movimiento','Allocate movement'), obligation: tr('Nueva obligación','New obligation'), invoice: tr('Registrar factura de demo','Record demo invoice'), credit: tr('Simular acuerdo de crédito','Simulate credit agreement'), promise: props.record?.obligationId ? tr('Renegociar promesa','Renegotiate promise') : tr('Nueva promesa de pago','New payment promise'), settle: tr('Registrar pago o cobro','Record payment or collection'), transfer: tr('Transferir entre cuentas','Transfer between accounts'), apply: tr('Vincular movimiento existente','Link existing movement'), reverse: tr('Revertir con historial','Reverse with history'), statementMovement: tr('Crear desde extracto','Create from statement'), reset: tr('Reiniciar datos de demo','Reset demo data') }));
const fields = computed(() => {
  const parties = partyOptions.value;
  const ownership = [field('ownerId','Dueño económico / fondos utilizados','Economic owner / funds used','select',parties), field('projectId','Proyecto / destino','Project / purpose','select',projectOptions.value,false), field('responsibleId','Persona responsable','Responsible person','select',parties)];
  const obligationFields = [field('direction','Tipo de obligación','Obligation type','select',[['payable',tr('Por pagar','Payable')],['receivable',tr('Por cobrar','Receivable')]]),field('partyId','Contraparte','Counterparty','select',parties),...ownership,field('currency','Moneda','Currency','select',[['PEN','PEN'],['USD','USD']])];
  if (props.action === 'account') return [field('name','Nombre de la cuenta','Account name'),field('kind','Tipo','Type','select',[['bank',tr('Banco ficticio','Fictional bank')],['cash',tr('Caja','Cash')]]),field('currency','Moneda','Currency','select',[['PEN','PEN'],['USD','USD']]),field('holderId','Titular de la cuenta','Account holder','select',parties),field('ending','Últimos 4 dígitos (opcional)','Last 4 digits (optional)','text',null,false)];
  if (props.action === 'party') return [field('name','Nombre ficticio','Fictional name'),field('type','Tipo','Type','select',[['person',tr('Persona','Person')],['company',tr('Empresa','Company')]])];
  if (props.action === 'project') return [field('name','Nombre del proyecto','Project name'),...ownership.filter(f => f.key !== 'projectId'),field('currency','Moneda del presupuesto','Budget currency','select',[['PEN','PEN'],['USD','USD']]),field('amount','Presupuesto','Budget','money')];
  if (props.action === 'movement') return [field('accountId','Cuenta','Account','select',accountOptions.value),field('direction','Dirección','Direction','select',[['in',tr('Entrada','Inflow')],['out',tr('Salida','Outflow')]]),field('kind','Naturaleza','Nature','select',['income','expense','thirdParty','reimbursement','loan','opening','unclassified'].map(k=>[k,kindLabel(k)])),field('partyId','Quién envía / recibe','Who sends / receives','select',parties),field('amount','Importe','Amount','money'),field('bookedOn','Fecha del movimiento','Movement date','date'),field('reference','Referencia única en esta cuenta','Unique reference in this account'),field('description','Descripción','Description','textarea')];
  if (props.action === 'obligation') return [...obligationFields,field('amount','Importe total','Total amount','money'),field('dueOn','Vencimiento contractual','Contractual due date','date'),field('reference','Referencia','Reference'),field('description','Concepto','Description','textarea')];
  if (props.action === 'invoice') return [...obligationFields,field('reference','Serie y número de demo','Demo series and number'),field('issuedOn','Fecha del documento','Document date','date'),field('dueOn','Vencimiento','Due date','date'),field('description','Concepto general','Overall description'),field('taxAmount','Impuestos manuales (importe)','Manual taxes (amount)','money')];
  if (props.action === 'credit') return [...obligationFields,field('amount','Capital','Principal','money'),field('rate','Tasa efectiva anual (%)','Effective annual rate (%)','number'),field('months','Cuotas mensuales (1–60)','Monthly installments (1–60)','number'),field('dueOn','Primera cuota','First installment','date'),field('reference','Referencia del acuerdo','Agreement reference'),field('description','Nombre / propósito del crédito','Credit name / purpose')];
  if (props.action === 'settle') return [field('accountId','Cuenta de origen / destino','Source / destination account','select',accountOptions.value),field('ownerId','Dueño de los fondos','Owner of the funds','select',parties),field('amount','Importe a aplicar','Amount to apply','money'),field('bookedOn','Fecha efectiva de demo','Demo effective date','date'),field('reference','Referencia del movimiento','Movement reference'),field('description','Descripción','Description','textarea')];
  if (props.action === 'promise') return [field('obligationId','Obligación','Obligation','select',data.value.obligations.filter(o=>remaining(data.value,o)>0).map(o=>[o.id,o.reference+' · '+formatMoney(remaining(data.value,o),o.currency)])),field('amount','Importe comprometido','Promised amount','money'),field('promisedOn','Fecha prometida','Promised date','date'),field('note','Acuerdo / motivo de renegociación','Agreement / renegotiation reason','textarea')];
  if (props.action === 'transfer') return [field('fromId','Cuenta de origen','Source account','select',accountOptions.value),field('toId','Cuenta de destino','Destination account','select',accountOptions.value),...ownership,field('amount','Importe','Amount','money'),field('bookedOn','Fecha','Date','date'),field('reference','Referencia','Reference'),field('description','Motivo','Reason')];
  if (props.action === 'apply') return [field('movementId','Movimiento disponible de la misma contraparte','Available movement from the same counterparty','select',data.value.movements.filter(m => { const a=data.value.accounts.find(a=>a.id===m.accountId); const used=data.value.applications.filter(x=>x.movementId===m.id).reduce((s,x)=>s+x.cents,0);return !m.reversedBy&&!m.reversalOf&&!m.transferId&&a.currency===props.record.currency&&m.partyId===props.record.partyId&&Math.sign(m.signedCents)===(props.record.direction==='payable'?-1:1)&&Math.abs(m.signedCents)>used; }).map(m=>[m.id,m.reference+' · '+formatMoney(Math.abs(m.signedCents),props.record.currency)])),field('amount','Importe que se aplica','Amount to apply','money')];
  if (props.action === 'reverse') return [field('reason','Motivo del reverso','Reason for reversal','textarea')];
  if (props.action === 'statementMovement') return [field('partyId','Contraparte ficticia','Fictional counterparty','select',parties)];
  return [];
});
watch(() => props.action, action => {
  Object.keys(form).forEach(key => delete form[key]); error.value = null; requestId.value = crypto.randomUUID(); if (!action || !data.value) return;
  const r = props.record || {}; const o = r.obligationId ? data.value.obligations.find(o=>o.id===r.obligationId) : r;
  Object.assign(form, { id: r.id, name: '', type: 'person', currency: r.currency || 'PEN', holderId: 'party-self', kind: 'thirdParty', direction: r.direction || 'payable', partyId: r.partyId || 'party-company', ownerId: r.ownerId || 'party-company', responsibleId: r.responsibleId || 'party-self', projectId: r.projectId || '', accountId: data.value.accounts.find(a=>a.currency===(r.currency||'PEN'))?.id || '', amount: r.totalCents ? (remaining(data.value,r)/100).toFixed(2) : '100.00', bookedOn: today(), dueOn: shift(today(), 7), promisedOn: shift(today(), 2), issuedOn: today(), reference: 'DEMO-' + crypto.randomUUID().slice(0,8).toUpperCase(), description: '', note: '', reason: '', ending: '', months: 6, rate: 0, taxAmount: '0.00', obligationId: r.obligationId || (action==='promise' ? r.id : ''), fromId: data.value.accounts[0]?.id, toId: data.value.accounts.find(a=>a.id!=='account-pen'&&a.currency==='PEN')?.id, allocations: [], lines: [{ description: '', quantity: 1, unitAmount: '100.00' }] });
  if (action === 'account') form.kind = 'bank';
  if (action === 'movement') { form.direction = 'in'; form.allocations = [{ ownerId: 'party-company', projectId: 'project-event', responsibleId: 'party-self', amount: form.amount }]; }
  if (action === 'allocate') { form.amount=(Math.abs(r.signedCents)/100).toFixed(2); form.allocations=r.allocations.length?r.allocations.map(a=>({...a,amount:(a.cents/100).toFixed(2)})):[{ ownerId:'party-company',projectId:'',responsibleId:'party-self',amount:form.amount }]; }
  if (action === 'settle') { form.description=r.description; form.ownerId=r.ownerId; }
  if (action === 'promise') { form.amount = (r.cents ? r.cents/100 : o?.totalCents ? remaining(data.value,o)/100 : 100).toFixed(2); if (r.obligationId) { form.replaceId=r.id; form.note=r.note; } }
  if (action === 'transfer') { form.ownerId='party-self'; form.description=tr('Transferencia de demo','Demo transfer'); }
  if (action === 'apply') { form.obligationId=r.id; form.movementId=''; }
}, { immediate: true });
watch(() => form.amount, amount => { if (props.action === 'movement' && form.allocations?.length===1) form.allocations[0].amount=amount; });
watch(() => form.obligationId, id => { if (props.action==='promise') { const o=data.value.obligations.find(o=>o.id===id); if(o) form.amount=(remaining(data.value,o)/100).toFixed(2); } });
const totalAllocation = computed(() => { try { return (form.allocations||[]).reduce((s,a)=>s+cents(a.amount),0); } catch{return 0;} });
const invoiceTotal = computed(() => { try { return form.lines.reduce((s,l)=>s+Number(l.quantity)*cents(l.unitAmount),0)+cents(form.taxAmount||'0',true); } catch{return 0;} });
const schedule = computed(() => { if(props.action!=='credit')return[]; try{return loanSchedule(cents(form.amount),Number(form.rate),Number(form.months),form.dueOn);}catch{return[];} });
const account = computed(() => data.value?.accounts.find(a=>a.id===form.accountId));
async function save() {
  if (state.busy) return; error.value=null;
  try {
    if(props.action==='reset') await reset(); else await perform(props.action,JSON.parse(JSON.stringify(form)),requestId.value);
    emit('close');
  } catch (e) { error.value={code:e.code,field:e.field}; await nextTick(); errorBox.value?.focus(); }
}
</script>

<template>
  <Dialog :visible="!!action" :header="titles[action]" modal :closable="!state.busy" :dismissableMask="false" class="f-dialog" :style="{width:'760px',maxWidth:'calc(100vw - 24px)'}" @update:visible="!$event && emit('close')">
    <form @submit.prevent="save" class="f-dialog-form">
      <p class="f-demo-line"><i class="pi pi-shield" aria-hidden="true"></i>{{ tr('Simulación local · sin envío de dinero ni conexión bancaria','Local simulation · no money sent and no bank connection') }}</p>
      <div v-if="error" ref="errorBox" tabindex="-1" role="alert" class="f-error">{{ errorMessage(error.code) }} <span v-if="error.field">({{ fields.find(f=>f.key===error.field)?.label || error.field }})</span></div>
      <p v-if="action==='reset'" class="f-error">{{ tr('Se reemplazarán solo los datos de esta demo financiera en este navegador. Exporta una copia si deseas conservar tus cambios.','Only this financial demo’s data in this browser will be replaced. Export a copy to keep your changes.') }}</p>
      <p v-if="action==='settle' && record" class="f-context">{{ record.reference }} · {{ tr('Pendiente','Outstanding') }}: <strong>{{ formatMoney(remaining(data,record),record.currency) }}</strong></p>
      <p v-if="action==='statementMovement'" class="f-context">{{ tr('Esta acción crea un único movimiento sin asignaciones y lo vincula al extracto. Después completa su clasificación.','This creates one unallocated movement and links it to the statement. Complete its classification afterwards.') }}</p>
      <div class="f-form-grid">
        <div v-for="f in fields" :key="f.key" class="f-field" :class="{'f-span':f.type==='textarea'}">
          <label :for="'finance-'+f.key">{{ f.label }} <span v-if="f.required" aria-hidden="true">*</span></label>
          <select v-if="f.type==='select'" :id="'finance-'+f.key" v-model="form[f.key]" :required="f.required" :aria-invalid="error?.field===f.key"><option v-if="!f.options?.some(o=>o[0]==='')" value="" disabled>{{ tr('Selecciona','Select') }}</option><option v-for="option in f.options" :key="option[0]" :value="option[0]">{{ option[1] }}</option></select>
          <textarea v-else-if="f.type==='textarea'" :id="'finance-'+f.key" v-model="form[f.key]" rows="3" maxlength="200" :required="f.required" :aria-invalid="error?.field===f.key"></textarea>
          <input v-else :id="'finance-'+f.key" v-model="form[f.key]" :type="f.type==='money'?'text':f.type" :inputmode="f.type==='money'?'decimal':undefined" :required="f.required" :maxlength="f.key==='ending'?4:160" :max="f.type==='date'&&['bookedOn','issuedOn'].includes(f.key)?today():undefined" :step="f.type==='number'?'any':undefined" :aria-invalid="error?.field===f.key" />
        </div>
      </div>
      <div v-if="action==='movement'||action==='allocate'" class="f-allocation-editor">
        <div class="f-section-heading"><div><h3>{{ tr('Asignaciones económicas','Economic allocations') }}</h3><p>{{ tr('Puedes repartir el importe. Lo que falte quedará por clasificar.','Split the amount. Any remainder stays unclassified.') }}</p></div><Button :label="tr('Añadir','Add')" icon="pi pi-plus" size="small" severity="secondary" type="button" @click="form.allocations.push({ownerId:'party-company',projectId:'',responsibleId:'party-self',amount:''})" /></div>
        <fieldset v-for="(line,index) in form.allocations" :key="index" class="f-allocation-row"><legend>{{ tr('Asignación','Allocation') }} {{ index+1 }}</legend>
          <label>{{ tr('Dueño','Owner') }}<select v-model="line.ownerId" required><option v-for="p in partyOptions" :value="p[0]" :key="p[0]">{{ p[1] }}</option></select></label>
          <label>{{ tr('Proyecto','Project') }}<select v-model="line.projectId"><option v-for="p in projectOptions" :value="p[0]" :key="p[0]">{{ p[1] }}</option></select></label>
          <label>{{ tr('Responsable','Responsible') }}<select v-model="line.responsibleId" required><option v-for="p in partyOptions" :value="p[0]" :key="p[0]">{{ p[1] }}</option></select></label>
          <label>{{ tr('Importe','Amount') }}<input v-model="line.amount" inputmode="decimal" required /></label>
          <button type="button" class="f-icon-button" :aria-label="tr('Eliminar asignación','Remove allocation')+' '+(index+1)" @click="form.allocations.splice(index,1)"><i class="pi pi-trash" aria-hidden="true"></i></button>
        </fieldset>
        <p class="f-context">{{ tr('Total asignado','Allocated total') }}: <strong>{{ formatMoney(totalAllocation,account?.currency||record?.currency||data.accounts.find(a=>a.id===record?.accountId)?.currency||'PEN') }}</strong></p>
      </div>
      <div v-if="action==='invoice'" class="f-allocation-editor"><div class="f-section-heading"><h3>{{ tr('Conceptos de la factura','Invoice items') }}</h3><Button type="button" :label="tr('Añadir concepto','Add item')" size="small" severity="secondary" @click="form.lines.push({description:'',quantity:1,unitAmount:''})" /></div>
        <fieldset v-for="(line,index) in form.lines" :key="index" class="f-invoice-row"><legend>{{ tr('Concepto','Item') }} {{ index+1 }}</legend><label>{{ tr('Descripción','Description') }}<input v-model="line.description" required maxlength="160" /></label><label>{{ tr('Cantidad','Quantity') }}<input v-model="line.quantity" type="number" min="1" max="1000" step="1" required /></label><label>{{ tr('Precio unitario','Unit price') }}<input v-model="line.unitAmount" inputmode="decimal" required /></label><button type="button" class="f-icon-button" :aria-label="tr('Eliminar concepto','Remove item')+' '+(index+1)" @click="form.lines.splice(index,1)"><i class="pi pi-trash" aria-hidden="true"></i></button></fieldset>
        <p class="f-context">{{ tr('Total documental','Document total') }}: <strong>{{ formatMoney(invoiceTotal,form.currency) }}</strong> · {{ tr('Se creará una sola obligación vinculada.','One linked obligation will be created.') }}</p>
      </div>
      <div v-if="action==='credit'&&schedule.length" class="f-context">{{ tr('Vista previa','Preview') }}: {{ schedule.length }} {{ tr('cuotas · total','installments · total') }} <strong>{{ formatMoney(schedule.reduce((s,i)=>s+i.totalCents,0),form.currency) }}</strong><br>{{ tr('No se registra ningún desembolso automáticamente. La última cuota ajusta el redondeo del capital.','No disbursement is recorded automatically. The last installment adjusts principal rounding.') }}</div>
      <p v-if="action==='settle'&&account" class="f-context">{{ tr('Saldo de la cuenta','Account balance') }}: {{ formatMoney(accountBalance(data,account.id),account.currency) }} · {{ tr('Fondos del dueño elegido','Selected owner’s funds') }}: {{ formatMoney(ownerBalance(data,account.id,form.ownerId),account.currency) }}<br><span v-if="record.direction==='payable'&&form.ownerId!==record.ownerId">{{ tr('Se creará una cuenta por cobrar a favor del dueño que adelanta el dinero.','A reimbursement receivable will be created for the owner advancing the money.') }}</span></p>
      <footer class="f-dialog-actions"><Button type="button" :label="tr('Cancelar','Cancel')" severity="secondary" outlined :disabled="state.busy" @click="emit('close')" /><Button type="submit" :label="action==='reset'?tr('Sí, reiniciar demo','Yes, reset demo'):tr('Guardar en demo','Save in demo')" :severity="action==='reset'?'danger':undefined" :loading="state.busy" :disabled="state.busy" /></footer>
    </form>
  </Dialog>
</template>

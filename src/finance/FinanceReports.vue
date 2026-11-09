<script setup>
import { computed, reactive, ref, watch, onMounted } from 'vue';
import Button from 'primevue/button';
import { locale, formatMoney, formatDate } from '../i18n/index.js';
import { tr, kindLabel } from './copy.js';
import { today, shift } from '../demo/infrastructure/seed.js';
import { buildStatement, statementCsv, ownerName, UNALLOCATED } from '../contexts/reporting/domain/statements.js';

const props=defineProps({data:{type:Object,required:true},revision:Number,connected:Boolean});
const first=props.data.accounts[0];
const draft=reactive({currency:first?.currency||'PEN',accountId:first?.id||'',ownerId:'',from:shift(today(),-29),to:today()});
const applied=ref(null), error=ref(''), errorBox=ref(null);
const english=computed(()=>locale.value==='en-US');
const accounts=computed(()=>props.data.accounts.filter(a=>a.currency===draft.currency));
const dirty=computed(()=>!applied.value||Object.keys(draft).some(key=>draft[key]!==applied.value[key]));
const statement=computed(()=>{if(dirty.value)return null;try{return buildStatement(props.data,applied.value);}catch{return null;}});
const accountLabel=computed(()=>statement.value?.filters.accountId?statement.value.accounts[0].name:tr('Todas las cuentas en esta moneda','All accounts in this currency'));
const ownerLabel=computed(()=>ownerName(props.data,draft.ownerId,english.value));
const missingOpening=computed(()=>statement.value?.coverage.filter(a=>!a.hasOpening).map(a=>a.accountName)||[]);
const money=value=>formatMoney(value,draft.currency);
const errorText=computed(()=>({
  period:tr('Revisa las fechas: Desde debe ser anterior o igual a Hasta.','Check the dates: From must be on or before To.'),
  future:tr('Elige una fecha hasta hoy. Este estado usa dinero ya registrado.','Choose a date up to today. This statement uses recorded money.'),
  currency:tr('Elige soles o dólares. No se suman monedas diferentes.','Choose soles or dollars. Different currencies are never added together.'),
  accountCurrency:tr('La cuenta debe usar la moneda elegida.','The account must use the chosen currency.'),
  account:tr('Elige una cuenta disponible.','Choose an available account.'),
  noAccounts:tr('No hay cuentas en esta moneda. Agrega una desde Mi dinero.','There are no accounts in this currency. Add one in My money.'),
  owner:tr('Elige una persona o empresa disponible.','Choose an available person or business.'),
  range:tr('Los importes superan el límite de cálculo.','The amounts exceed the calculation limit.'),
}[error.value]||tr('No se pudo preparar el estado. Revisa los filtros.','The statement could not be prepared. Check the filters.')));
watch(()=>draft.currency,()=>{if(draft.accountId&&!accounts.value.some(a=>a.id===draft.accountId))draft.accountId=accounts.value[0]?.id||'';});
watch(()=>props.data,()=>{if(!dirty.value)generate();});
function generate(){
  error.value='';
  try{buildStatement(props.data,{...draft});applied.value={...draft};}
  catch(e){error.value=e.code||'unknown';applied.value=null;requestAnimationFrame(()=>errorBox.value?.focus());}
}
function period(month){draft.to=today();draft.from=month?today().slice(0,7)+'-01':shift(today(),-29);}
function download(){
  if(!statement.value)return;
  const report=statement.value;
  const slug=value=>String(value||'todos').replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,50);
  const file=`creditor-estado-${report.filters.currency}-${slug(report.filters.accountId)}-${slug(report.filters.ownerId)}-${report.filters.from}-${report.filters.to}.csv`;
  const url=URL.createObjectURL(new Blob([statementCsv(props.data,report,english.value,props.connected)],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function print(){if(statement.value)window.print();}
onMounted(generate);
</script>

<template>
  <section class="f-reports" :aria-label="tr('Informes y estados de cuenta','Reports and statements')">
    <form class="f-card f-report-filters" @submit.prevent="generate">
      <h2>{{ tr('1. Elige qué quieres revisar','1. Choose what to review') }}</h2>
      <p>{{ tr('Usa una cuenta y un periodo. Si guardas dinero de otros, puedes ver solo la parte de una persona.','Choose an account and period. If you hold money for others, you can review one person’s share.') }}</p>
      <div class="f-report-filter-grid">
        <label class="f-field" for="report-currency">{{ tr('Moneda','Currency') }}<select id="report-currency" v-model="draft.currency"><option value="PEN">{{ tr('Soles (PEN)','Soles (PEN)') }}</option><option value="USD">{{ tr('Dólares (USD)','Dollars (USD)') }}</option></select></label>
        <label class="f-field" for="report-account">{{ tr('Cuenta o caja','Account or cash box') }}<select id="report-account" v-model="draft.accountId"><option value="">{{ tr('Todas en esta moneda','All in this currency') }}</option><option v-for="a in accounts" :key="a.id" :value="a.id">{{ a.name }}</option></select></label>
        <label class="f-field" for="report-owner">{{ tr('Dinero de','Whose money') }}<select id="report-owner" v-model="draft.ownerId"><option value="">{{ tr('Todo el dinero','All money') }}</option><option v-for="p in data.parties" :key="p.id" :value="p.id">{{ p.name }}</option><option :value="UNALLOCATED">{{ tr('Dinero por separar','Not yet separated') }}</option></select></label>
        <label class="f-field" for="report-from">{{ tr('Desde','From') }}<input id="report-from" v-model="draft.from" type="date" min="2000-01-01" :max="today()" required :aria-invalid="['period','future'].includes(error)" /></label>
        <label class="f-field" for="report-to">{{ tr('Hasta (incluye este día)','To (including this day)') }}<input id="report-to" v-model="draft.to" type="date" min="2000-01-01" :max="today()" required :aria-invalid="['period','future'].includes(error)" /></label>
      </div>
      <div class="f-report-presets"><span>{{ tr('Periodo rápido:','Quick period:') }}</span><button type="button" class="f-text-link" @click="period(false)">{{ tr('Últimos 30 días','Last 30 days') }}</button><button type="button" class="f-text-link" @click="period(true)">{{ tr('Este mes','This month') }}</button></div>
      <p v-if="error" ref="errorBox" tabindex="-1" role="alert" class="f-error">{{ errorText }}</p>
      <Button type="submit" :label="tr('Ver estado de cuenta','View account statement')" icon="pi pi-search" />
      <p v-if="dirty&&!error" role="status" class="f-report-pending">{{ tr('Pulsa Ver estado de cuenta para aplicar estos filtros.','Choose View account statement to apply these filters.') }}</p>
    </form>

    <div class="f-report-actions">
      <div><h2>{{ tr('2. Revisa o descarga','2. Review or download') }}</h2><p>{{ tr('El CSV se abre como tabla. Para PDF, elige Guardar como PDF en la ventana de impresión.','Open CSV as a table. For PDF, choose Save as PDF in the print dialog.') }}</p></div>
      <div><Button type="button" :label="tr('Descargar CSV','Download CSV')" icon="pi pi-download" :disabled="!statement" @click="download" /><Button type="button" :label="tr('Imprimir o guardar PDF','Print or save PDF')" icon="pi pi-print" severity="secondary" outlined :disabled="!statement" @click="print" /></div>
    </div>

    <article v-if="statement" class="f-report-output" aria-labelledby="f-statement-title">
      <header class="f-report-heading"><span class="f-eyebrow">CREDITOR<template v-if="!connected"> · DEMO</template></span><h2 id="f-statement-title">{{ tr('Estado de cuenta','Account statement') }}</h2><p class="f-report-period">{{ formatDate(draft.from) }} — {{ formatDate(draft.to) }} · {{ draft.currency }}</p><dl class="f-report-scope"><div><dt>{{ tr('Cuenta','Account') }}</dt><dd>{{ accountLabel }}</dd></div><div><dt>{{ tr('Dinero de','Whose money') }}</dt><dd>{{ ownerLabel }}</dd></div></dl><p>{{ connected ? tr('Calculado con los registros disponibles de tu negocio. No es un estado oficial de banco.','Calculated from your available business records. This is not an official bank statement.') : tr('Calculado con los registros disponibles de esta demo. No es un estado oficial de banco.','Calculated from available demo records. This is not an official bank statement.') }}</p></header>
      <div class="f-report-totals" :aria-label="tr('Saldos del estado','Statement balances')">
        <div data-testid="report-opening"><span>{{ tr('Saldo inicial','Opening balance') }}</span><strong>{{ money(statement.openingCents) }}</strong><small>{{ tr('Antes del día Desde','Before the From date') }}</small></div>
        <div data-testid="report-inflow"><span>{{ tr('Entradas / abonos','Money in / credits') }}</span><strong>{{ money(statement.inflowCents) }}</strong><small>{{ tr('Durante el periodo','During the period') }}</small></div>
        <div data-testid="report-outflow"><span>{{ tr('Salidas / cargos','Money out / debits') }}</span><strong>{{ money(statement.outflowCents) }}</strong><small>{{ tr('Durante el periodo','During the period') }}</small></div>
        <div data-testid="report-closing" class="f-report-closing"><span>{{ tr('Saldo final','Closing balance') }}</span><strong>{{ money(statement.closingCents) }}</strong><small>{{ tr('Inicial + entradas − salidas','Opening + money in − money out') }}</small></div>
      </div>
      <p v-if="draft.ownerId" class="f-context">{{ tr('Aquí se suma solo la parte seleccionada, aunque el movimiento completo sea mayor.','Only the selected share is counted here, even when the whole movement is larger.') }}</p>
      <p v-if="statement.unallocatedClosingCents!==0&&draft.ownerId!==UNALLOCATED" class="f-role-notice">{{ tr('Dinero de estas cuentas aún por separar al cierre:','Money in these accounts not yet separated at closing:') }} <strong>{{ money(statement.unallocatedClosingCents) }}</strong>. {{ tr('No se atribuye a ninguna persona hasta clasificarlo.','It is not attributed to anyone until classified.') }}</p>

      <div class="f-card f-table-wrap f-report-desktop" tabindex="0" role="region" :aria-label="tr('Movimientos y saldo acumulado','Entries and running balance')">
        <table class="f-table f-report-table"><caption class="sr-only">{{ tr('Movimientos del periodo','Entries in the period') }}: {{ statement.rows.length }}</caption><thead><tr><th scope="col">{{ tr('Fecha','Date') }}</th><th scope="col">{{ tr('Movimiento','Entry') }}</th><th scope="col" class="f-align-right">{{ tr('Abono · entró','Credit · in') }}</th><th scope="col" class="f-align-right">{{ tr('Cargo · salió','Debit · out') }}</th><th scope="col" class="f-align-right">{{ tr('Saldo','Balance') }}</th></tr></thead><tbody>
          <tr class="f-report-balance-row"><th scope="row" colspan="4">{{ tr('Saldo inicial, antes del periodo','Opening balance, before the period') }}</th><td class="f-align-right">{{ money(statement.openingCents) }}</td></tr>
          <tr v-for="row in statement.rows" :key="row.id"><td>{{ formatDate(row.bookedOn) }}</td><td><strong>{{ row.reference }}</strong><span>{{ row.description }}</span><small>{{ row.accountName }} · {{ kindLabel(row.kind) }}</small><small v-if="draft.ownerId">{{ tr('Movimiento completo','Whole movement') }}: {{ money(row.totalSignedCents) }} · {{ tr('Parte incluida','Included share') }}: {{ money(row.signedCents) }}</small></td><td class="f-align-right">{{ row.inflowCents?money(row.inflowCents):'—' }}</td><td class="f-align-right">{{ row.outflowCents?money(row.outflowCents):'—' }}</td><td class="f-align-right"><strong>{{ money(row.balanceCents) }}</strong></td></tr>
          <tr v-if="!statement.rows.length"><td colspan="5" class="f-empty">{{ tr('No hay movimientos en este periodo. El saldo inicial se mantiene.','No entries in this period. The opening balance is carried forward.') }}</td></tr>
        </tbody><tfoot><tr class="f-report-balance-row"><th scope="row" colspan="4">{{ tr('Saldo final','Closing balance') }}</th><td class="f-align-right"><strong>{{ money(statement.closingCents) }}</strong></td></tr></tfoot></table>
      </div>

      <div class="f-report-mobile"><p class="f-report-mobile-balance">{{ tr('Saldo inicial','Opening balance') }}: <strong>{{ money(statement.openingCents) }}</strong></p><article v-for="row in statement.rows" :key="row.id" class="f-card"><h3>{{ row.reference }}</h3><p>{{ formatDate(row.bookedOn) }} · {{ row.accountName }}</p><p>{{ row.description }}</p><span class="f-chip">{{ kindLabel(row.kind) }}</span><dl class="f-mini-list"><div><dt>{{ row.inflowCents?tr('Abono · entró','Credit · in'):tr('Cargo · salió','Debit · out') }}</dt><dd>{{ money(Math.abs(row.signedCents)) }}</dd></div><div><dt>{{ tr('Saldo después','Balance afterward') }}</dt><dd><strong>{{ money(row.balanceCents) }}</strong></dd></div></dl><p v-if="draft.ownerId" class="f-small">{{ tr('Movimiento completo','Whole movement') }}: {{ money(row.totalSignedCents) }} · {{ tr('Parte incluida','Included share') }}: {{ money(row.signedCents) }}</p></article><p v-if="!statement.rows.length" class="f-card">{{ tr('No hay movimientos en este periodo. El saldo inicial se mantiene.','No entries in this period. The opening balance is carried forward.') }}</p><p class="f-report-mobile-balance">{{ tr('Saldo final','Closing balance') }}: <strong>{{ money(statement.closingCents) }}</strong></p></div>

      <div class="f-report-notes"><h3>{{ tr('Cómo se calculó','How it was calculated') }}</h3><ul><li>{{ tr('Saldo inicial: suma de registros anteriores a Desde. Saldo final: inicial más abonos menos cargos, hasta el día Hasta incluido.','Opening balance: records before From. Closing: opening plus credits minus debits, including the To date.') }}</li><li v-if="missingOpening.length">{{ tr('No hay un saldo de origen registrado en:','No opening entry is recorded for:') }} {{ missingOpening.join(', ') }}. {{ tr('Se parte de cero antes del primer registro disponible; si faltan movimientos, el estado estará incompleto.','Zero is assumed before the first available record; missing entries make the statement incomplete.') }}</li><li>{{ tr('Las transferencias y correcciones se incluyen para cuadrar el saldo. Las entradas no equivalen a ventas ni ganancias.','Transfers and corrections are included to reconcile balances. Money in is not the same as sales or profit.') }}</li><li>{{ tr('Se usa la clasificación actual de los dueños. No se reconstruyen repartos anteriores a una edición. En una misma fecha se usa la hora y el orden de registro disponibles.','Current ownership allocations are used. Previous allocations before edits are not reconstructed. Within a date, available recording time and order are used.') }}</li></ul><p>{{ tr('No suma monedas distintas ni incluye deudas todavía no pagadas. Las deudas se consultan en Cobros y pagos.','Different currencies are never combined and unpaid debts are excluded. Review debts in Payments and collections.') }}</p></div>
    </article>
  </section>
</template>

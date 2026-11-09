import { locale } from '../i18n/index.js';
export const tr = (es, en) => locale.value === 'es-419' ? es : en;
// Keep every existing route. The sidebar presents five tasks, including reports, instead of twelve modules.
export const navigation = [
  ['overview','pi-home','Inicio','Home'],
  ['accounts','pi-wallet','Mis cuentas','My accounts'],
  ['movements','pi-arrow-right-arrow-left','Entradas y salidas','Money in and out'],
  ['funds','pi-users','Dinero de otras personas',"Other people's money"],
  ['projects','pi-briefcase','Trabajos y eventos','Jobs and events'],
  ['obligations','pi-calendar','Cobros y pagos','Payments and collections'],
  ['invoices','pi-file','Facturas','Invoices'],
  ['credits','pi-percentage','Préstamos y cuotas','Loans and installments'],
  ['promises','pi-clock','Fechas acordadas','Agreed payment dates'],
  ['transfers','pi-send','Pasar dinero entre cuentas','Move money between accounts'],
  ['reconciliation','pi-check-square','Revisar con mi banco','Check against my bank'],
  ['reports','pi-chart-bar','Informes y estados de cuenta','Reports and statements'],
  ['guide','pi-question-circle','Ayuda y actividad','Help and activity'],
];
export const taskGroups = [
  { id:'home', icon:'pi-home', label:['Inicio','Home'], hint:['Cómo va tu negocio','How your business is doing'], sections:['overview'], primary:['overview'], more:[] },
  { id:'money', icon:'pi-wallet', label:['Mi dinero','My money'], hint:['Anota lo que entra y sale','Record money in and out'], sections:['movements','accounts','transfers','reconciliation'], primary:['movements','accounts'], more:['transfers','reconciliation'] },
  { id:'payments', icon:'pi-calendar', label:['Cobros y pagos','Payments and collections'], hint:['Lo que debes y te deben','What you owe and are owed'], sections:['obligations','invoices','credits','promises'], primary:['obligations','invoices'], more:['credits','promises'] },
  { id:'business', icon:'pi-briefcase', label:['Mi negocio','My business'], hint:['Personas, trabajos y eventos','People, jobs and events'], sections:['funds','projects'], primary:['funds','projects'], more:[] },
  { id:'reports', icon:'pi-chart-bar', label:['Informes','Reports'], hint:['Saldos y estados de cuenta','Balances and account statements'], sections:['reports'], primary:['reports'], more:[] },
];
export const groupForSection = section => taskGroups.find(group => group.sections.includes(section));
export const guides = {
  reports: [['¿Cómo leo mi estado de cuenta?','How do I read my statement?'],['Consulta saldos por cuenta, periodo y dueño. Descarga una tabla o imprime tu estado.','Review balances by account, period and owner. Download a table or print your statement.'],['El saldo inicial viene de lo anotado antes del periodo. Aumenta con abonos y baja con cargos. Al elegir una persona, solo se cuenta su parte.','Opening balance comes from earlier entries. Credits increase it and debits reduce it. Choosing a person counts only their share.']],
  overview: [['¿Por dónde empiezo?','Where do I start?'],['Consulta tu dinero y los cobros o pagos pendientes.','Check your money and pending payments or collections.'],['Para anotar dinero que entra o sale, entra en Mi dinero. Para una deuda, usa Cobros y pagos.','Use My money to record money in or out. For a debt, use Payments and collections.']],
  accounts: [['¿Cómo agrego una cuenta?','How do I add an account?'],['Ve cuánto tienes en caja o en cada cuenta.','See how much you have in cash or in each account.'],['Agrega tu caja o cuenta y luego anota su saldo inicial en Entradas y salidas. Aquí solo la registras; no se abre una cuenta bancaria.','Add your cash box or account, then record its opening balance in Money in and out. This only records it; it does not open a bank account.']],
  movements: [['¿Qué debo anotar?','What should I record?'],['Anota cada entrada o salida de dinero una sola vez.','Record each inflow or outflow once.'],['Elige la cuenta, el importe y el motivo. Indica de quién es el dinero: una venta, un préstamo y dinero de otra persona no son lo mismo.','Choose the account, amount and reason. Say whose money it is: a sale, a loan and another person’s money are different.']],
  funds: [['¿Ese dinero me pertenece?','Does that money belong to me?'],['Separa tu dinero del que guardas para otras personas.','Separate your money from money you hold for others.'],['Tener dinero en tu cuenta no lo convierte en tuyo. Aquí ves cuánto pertenece a cada persona o empresa y en qué cuenta está.','Money in your account is not always yours. See how much belongs to each person or business and where it is held.']],
  projects: [['¿Para qué sirve un trabajo o evento?','Why add a job or event?'],['Reúne los ingresos y gastos de cada trabajo o evento.','Keep each job or event’s income and expenses together.'],['Ponle un nombre y un límite de gasto. Al anotar entradas o salidas, elige ese trabajo. El presupuesto es un límite, no dinero disponible.','Give it a name and spending limit. Select it when recording money in or out. A budget is a limit, not available cash.']],
  obligations: [['¿Anotar una deuda ya mueve dinero?','Does recording a debt move money?'],['Lleva el control de lo que debes y de lo que te deben.','Keep track of what you owe and what others owe you.'],['Anota la deuda y su fecha. Cuando haya un pago, pulsa Pagar o Cobrar; puedes registrar solo una parte. Si ya anotaste el movimiento, vincúlalo para no repetirlo.','Record the debt and due date. When money changes hands, choose Pay or Collect; partial payments are allowed. Link an existing entry if you already recorded the money.']],
  invoices: [['¿Qué pasa al agregar una factura?','What happens when I add an invoice?'],['Guarda el detalle de una factura recibida o por cobrar.','Keep the details of a received or receivable invoice.'],['Agrega conceptos, cantidades e impuestos. Su total aparece en Cobros y pagos. Esta demo no emite facturas tributarias.','Add items, quantities and taxes. Its total appears in Payments and collections. This demo does not issue tax invoices.']],
  credits: [['¿Cómo registro las cuotas?','How do I record installments?'],['Organiza un préstamo y sus pagos mensuales.','Organize a loan and its monthly payments.'],['Indica el importe, la tasa anual y el número de meses. Las cuotas aparecen en Cobros y pagos. Si recibes o entregas el dinero, anótalo aparte en Mi dinero.','Enter the amount, annual rate and number of months. Installments appear in Payments and collections. Record any money received or lent separately in My money.']],
  promises: [['¿Una fecha acordada cuenta como pago?','Does an agreed date count as a payment?'],['Recuerda cuándo se ha acordado pagar una deuda.','Remember when a debt was agreed to be paid.'],['No cuenta como un pago. El avance cambia cuando registras un cobro o pago. Si acuerdan otra fecha, usa Cambiar acuerdo para conservar el anterior.','It is not a payment. Progress changes when you record a payment or collection. Use Change agreement to keep the previous agreement in the history.']],
  transfers: [['¿Por qué no anoto esto como una venta?','Why is this not a sale?'],['Pasa dinero de una cuenta a otra sin contar un ingreso nuevo.','Move money between accounts without counting new income.'],['Elige de dónde sale y a dónde llega. Ambas cuentas deben usar la misma moneda y tener fondos suficientes. El dinero sigue perteneciendo a la misma persona.','Choose the source and destination. Accounts must use the same currency and have sufficient funds. The owner of the money stays the same.']],
  reconciliation: [['¿Cómo reviso sin duplicar?','How do I check without duplicates?'],['Compara lo anotado con un archivo de tu banco.','Compare your records against a bank statement file.'],['Revisa el CSV, importa las filas y busca el movimiento que ya anotaste. Crea uno solo si falta. Importar el archivo no cambia tus saldos. En esta demo se usa un ejemplo ficticio.','Preview the CSV, import its rows and find the entry you already recorded. Create one only if it is missing. Importing does not change balances. This demo uses a fictional example.']],
  guide: [['Aprende en tres pasos','Learn in three steps'],['Encuentra qué hacer y practica con los datos de ejemplo.','Find your next task and practice with the example data.'],['Empieza anotando una entrada o salida. Después prueba un cobro o pago. Usa Mi negocio si guardas dinero de otros o quieres separar trabajos.','Start with an inflow or outflow. Then try a payment or collection. Use My business for other people’s money or to separate jobs.']],
};
export const kindLabel = key => ({ income: tr('Ingreso propio','Own income'), expense: tr('Gasto','Expense'), thirdParty: tr('Fondo de tercero','Third-party fund'), reimbursement: tr('Reembolso','Reimbursement'), loan: tr('Desembolso de crédito','Credit disbursement'), opening: tr('Saldo inicial','Opening balance'), unclassified: tr('Por clasificar','Unclassified'), collection: tr('Cobro','Collection'), transfer: tr('Transferencia','Transfer'), reversal: tr('Reverso','Reversal') }[key] || key);
export const statusLabel = key => ({ pending: tr('Pendiente','Pending'), overdue: tr('Vencido','Overdue'), partial: tr('Parcial','Partial'), settled: tr('Cancelado','Settled'), active: tr('Vigente','Active'), fulfilled: tr('Cumplida','Fulfilled'), broken: tr('Incumplida','Broken'), renegotiated: tr('Renegociada','Renegotiated') }[key] || key);
export function errorMessage(code) {
  const messages = {
    amount: ['Usa un importe positivo, hasta 9.999.999,99 y máximo dos decimales.','Use a positive amount up to 9,999,999.99 with at most two decimal places.'],
    date: ['Revisa la fecha. Los movimientos no pueden estar en el futuro.','Check the date. Movements cannot be future-dated.'],
    future: ['El compromiso o la primera cuota debe ser desde hoy.','The commitment or first installment must be today or later.'],
    text: ['Completa los campos de texto con al menos dos caracteres y respeta su límite.','Complete text fields with at least two characters within their limit.'],
    duplicate: ['Esa referencia ya existe. Verifica antes de registrar otra operación.','That reference already exists. Check before recording another operation.'],
    allocation: ['La suma de asignaciones no puede superar el movimiento.','Allocations cannot exceed the movement.'],
    overpayment: ['El importe supera el saldo pendiente o el importe disponible para aplicar.','The amount exceeds the outstanding balance or available movement amount.'],
    currency: ['Las monedas deben coincidir; no se realiza conversión automática.','Currencies must match; no automatic conversion takes place.'],
    insufficient: ['La cuenta no tiene saldo suficiente.','The account has insufficient funds.'],
    ownerFunds: ['Ese dueño no tiene fondos suficientes en la cuenta. Revisa las asignaciones.','That owner has insufficient funds in the account. Review allocations.'],
    forbidden: ['Este rol de demostración solo puede consultar. Cambia a Owner o FinanceAdmin.','This demo role is read-only. Switch to Owner or FinanceAdmin.'],
    transfer: ['Elige cuentas distintas con la misma moneda.','Choose different accounts in the same currency.'],
    promiseExists: ['Ya existe una promesa vigente. Usa Renegociar para conservar su historial.','A current promise exists. Use Renegotiate to preserve its history.'],
    locked: ['El movimiento está aplicado, conciliado, revertido o es una transferencia. Su historial se conserva.','This movement is applied, reconciled, reversed or a transfer. Its history is preserved.'],
    reconcile: ['Revisa cuenta, importe y vínculos existentes. Una línea no se concilia dos veces.','Check account, amount and existing links. A statement line cannot be reconciled twice.'],
    application: ['El movimiento no es compatible con esa obligación.','The movement is not compatible with that obligation.'],
    csv: ['Usa date,description,amount,reference; fechas ISO, importes con punto y hasta 200 filas.','Use date,description,amount,reference; ISO dates, dot decimals and up to 200 rows.'],
    storage: ['No se pudo guardar. Los datos previos se conservaron; libera espacio e inténtalo otra vez.','Unable to save. Previous data was preserved; free space and retry.'],
    storageFull: ['La demo alcanzó su límite local. Exporta una copia antes de reiniciarla.','The demo reached its local limit. Export a copy before resetting it.'],
    corrupt: ['Los datos guardados no son compatibles o fueron alterados. No se sobrescribieron. Puedes reiniciar explícitamente la demo.','Saved data is incompatible or altered. It was not overwritten. You can explicitly reset the demo.'],
    stale: ['Los datos cambiaron en otra pestaña. Actualiza y revisa antes de reintentar.','Data changed in another tab. Refresh and review before retrying.'],
    idempotency: ['El identificador ya se usó con datos distintos. Abre una nueva operación.','The request identifier was already used with different data. Start a new operation.'],
    credit: ['Revisa capital, tasa efectiva anual (0–100 %) y plazo entero (1–60 meses).','Check principal, effective annual rate (0–100%) and whole term (1–60 months).'],
    invoice: ['Añade entre 1 y 20 conceptos con cantidades enteras positivas.','Add 1–20 items with positive whole quantities.'],
    ending: ['Solo se permiten los últimos cuatro dígitos, opcionales.','Only the last four digits are allowed, optionally.'],
    opening: ['El saldo inicial debe ser el primer movimiento de la cuenta.','An opening balance must be the first movement of an account.'],
  };
  const value = messages[code] || ['No se pudo completar la operación. Revisa los datos.','Unable to complete the operation. Check the data.']; return tr(...value);
}

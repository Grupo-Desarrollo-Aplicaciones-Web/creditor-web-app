<script setup>
import { computed } from 'vue';
import { tr } from './copy.js';
import { today } from '../demo/infrastructure/seed.js';
const props=defineProps({field:Object,modelValue:[String,Number],invalid:Boolean,action:String});
const emit=defineEmits(['update:modelValue']);
const id=computed(()=>'finance-'+props.field.key);
const hint=computed(()=>({
  amount:tr('Escribe el monto sin el símbolo de moneda. Ejemplo: 50.00.','Enter the amount without a currency symbol. For example: 50.00.'),
  description:tr('Un motivo corto para reconocerlo después. Ejemplo: venta de productos.','A short reason you will recognize later. For example: product sale.'),
  accountId:tr('Elige dónde entró o de dónde salió el dinero.','Choose where the money arrived or came from.'),
  ownerId:tr('Elige a quién pertenece, aunque la cuenta esté a otro nombre.','Choose who owns the money, even if the account has another holder.'),
  bookedOn:tr('Usa el día en que ocurrió. No se anotan movimientos futuros.','Use the day it happened. Future money entries are not allowed.'),
  dueOn:tr('Es la fecha límite para pagar o cobrar.','This is the deadline to pay or collect.'),
  reference:tr('Ya creamos un código. Cámbialo solo si necesitas usar tu comprobante.','A code is already provided. Change it only if you need your receipt reference.'),
  currency:tr('Soles (PEN) o dólares (USD). Los saldos se mantienen separados.','Soles (PEN) or dollars (USD). Balances stay separate.'),
  rate:tr('Tasa efectiva anual, entre 0 y 100 %. Usa 0 si no hay intereses.','Effective annual rate, from 0 to 100%. Use 0 for no interest.'),
  months:tr('Cuántos pagos mensuales habrá, de 1 a 60.','Number of monthly payments, from 1 to 60.'),
  kind:props.action==='movement'?tr('Una venta es un ingreso. El dinero que guardas para otra persona no es una venta.','A sale is income. Money you hold for another person is not a sale.'):null,
  partyId:tr('La persona o empresa con la que ocurrió esta operación.','The person or business on the other side of this entry.'),
}[props.field.key]||''));
</script>
<template>
  <div class="f-field" :class="{'f-span':field.type==='textarea'}">
    <label :for="id">{{ field.label }} <span v-if="field.required" aria-hidden="true">*</span><span v-if="field.required" class="sr-only">{{ tr('obligatorio','required') }}</span></label>
    <select v-if="field.type==='select'" :id="id" :value="modelValue" @change="emit('update:modelValue',$event.target.value)" :required="field.required" :aria-invalid="invalid" :aria-describedby="hint?id+'-help':undefined"><option v-if="!field.options?.some(o=>o[0]==='')" value="" disabled>{{ tr('Selecciona una opción','Choose an option') }}</option><option v-for="option in field.options" :key="option[0]" :value="option[0]">{{ option[1] }}</option></select>
    <textarea v-else-if="field.type==='textarea'" :id="id" :value="modelValue" @input="emit('update:modelValue',$event.target.value)" rows="2" maxlength="200" :required="field.required" :aria-invalid="invalid" :aria-describedby="hint?id+'-help':undefined" :placeholder="tr('Ejemplo: venta de productos','For example: product sale')"></textarea>
    <input v-else :id="id" :value="modelValue" @input="emit('update:modelValue',$event.target.value)" :type="field.type==='money'?'text':field.type" :inputmode="field.type==='money'?'decimal':undefined" :placeholder="field.type==='money'?'50.00':undefined" :required="field.required" :maxlength="field.key==='ending'?4:160" :max="field.type==='date'&&['bookedOn','issuedOn'].includes(field.key)?today():undefined" :step="field.type==='number'?'any':undefined" :aria-invalid="invalid" :aria-describedby="hint?id+'-help':undefined" />
    <small v-if="hint" :id="id+'-help'">{{ hint }}</small>
  </div>
</template>

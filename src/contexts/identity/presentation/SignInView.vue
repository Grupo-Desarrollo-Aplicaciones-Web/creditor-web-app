<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import Button from 'primevue/button';
import { tr } from '../../../i18n/index.js';
import { signIn } from '../application/session.js';

const router = useRouter();
const register = ref(false);
const form = reactive({ businessName: '', name: '', email: '', password: '' });
const busy = ref(false);
const error = ref('');

function toggleMode() {
  register.value = !register.value;
  error.value = '';
}
async function submit() {
  if (busy.value) return;
  busy.value = true;
  error.value = '';
  const { email, password, businessName, name } = form;
  try {
    await signIn(register.value ? 'register' : 'login', register.value
      ? { email, password, businessName, name } : { email, password });
    form.password = '';
    await router.replace('/workspace');
  } catch (failure) {
    error.value = [failure.message, ...Object.values(failure.fields ?? {}).flat()].filter(Boolean).join(' ');
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="f-page f-connected-page">
    <section class="f-card f-connected-auth">
    <span class="f-eyebrow">CREDITOR</span>
      <h1>{{ register ? tr('Crear negocio', 'Create business') : tr('Iniciar sesión', 'Sign in') }}</h1>
    <p>{{ tr('Accede a tu espacio de trabajo de CREDITOR.', 'Access your CREDITOR workspace.') }}</p>
    <form class="f-connected-form" @submit.prevent="submit">
      <label v-if="register">{{ tr('Negocio', 'Business') }}<input v-model.trim="form.businessName" required maxlength="120" autocomplete="organization" /></label>
      <label v-if="register">{{ tr('Nombre', 'Name') }}<input v-model.trim="form.name" required maxlength="120" autocomplete="name" /></label>
      <label>{{ tr('Correo electrónico', 'Email') }}<input v-model.trim="form.email" type="email" required maxlength="254" autocomplete="username" /></label>
      <label>{{ tr('Contraseña', 'Password') }}
        <input v-model="form.password" type="password" required :minlength="register ? 12 : undefined"
          :autocomplete="register ? 'new-password' : 'current-password'" />
      </label>
      <p v-if="register">{{ tr('Usa 12 o más caracteres con mayúscula, minúscula, número y símbolo.', 'Use at least 12 characters with uppercase, lowercase, a number and a symbol.') }}</p>
      <p v-if="error" class="f-error" role="alert">{{ error }}</p>
      <Button type="submit" :loading="busy" :label="register ? tr('Crear negocio', 'Create business') : tr('Iniciar sesión', 'Sign in')" />
    </form>
    <button type="button" class="f-text-link" :disabled="busy" @click="toggleMode">
      {{ register ? tr('Ya tengo cuenta', 'I already have an account') : tr('Crear un negocio', 'Create a business') }}
    </button>
  </section>
  </div>
</template>

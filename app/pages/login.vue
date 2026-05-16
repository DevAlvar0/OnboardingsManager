<template>
  <UContainer>
    <UForm v-if="hasAccount">
      <h1>Login</h1>
      <UFormField label="email" name="email">
        <UInput v-model="email" type="email" />
      </UFormField>

      <UFormField label="Password" name="password">
        <UInput v-model="password" type="password" />
      </UFormField>

      <UButton
        type="submit"
        @click="handleLogin"
        :loading="loading"
        :disabled="loading"
      >
        Submit
      </UButton>
    </UForm>
    <UForm v-else>
      <h1>Register</h1>
      <UFormField label="email" name="email">
        <UInput v-model="email" type="email" />
      </UFormField>

      <UFormField label="Password" name="password">
        <UInput v-model="password" type="password" />
      </UFormField>

      <UFormField label="Rol" name="password">
        <UInput v-model="rol" />
      </UFormField>

      <UButton
        type="submit"
        @click="handleRegister"
        :loading="loading"
        :disabled="loading"
      >
        Register
      </UButton>
    </UForm>
    <UButton @click="hasAccount = !hasAccount">
      {{ hasAccount ? "¿No tienes cuenta?" : "Ya tengo una cuenta" }}
    </UButton>
  </UContainer>
</template>

<script setup>
const email = ref("");
const password = ref("");
const rol = ref("");
const hasAccount = ref(true);
const loading = ref(false);

const { redirectByRole } = useAuthRedirect();
const supabase = useSupabaseClient();

async function handleLogin() {
  if (loading.value) return;
  loading.value = true;

  try {
    // 1. Extraemos el error de la respuesta de Supabase
    const { error } = await supabase.auth.signInWithPassword({
      email: email.value,
      password: password.value,
    });

    // 2. Si hay un error (ej. mala contraseña), forzamos a que salte al catch
    if (error) throw error;

    // 3. Solo si no hubo error, redirigimos
    await redirectByRole();
  } catch (error) {
    console.error("Error al iniciar sesión:", error.message);
    // Aquí podrías agregar un alert() o una variable reactiva para mostrar un mensaje en el HTML
  } finally {
    loading.value = false;
  }
}

async function handleRegister() {
  if (loading.value) return;
  loading.value = true;

  try {
    const { data, error } = await supabase.auth.signUp({
      email: email.value,
      password: password.value,
      options: {
        // 🔥 MAGIA: Guardamos el rol directamente en el sistema de Auth
        data: {
          rol: rol.value,
        },
      },
    });

    if (error) throw error;

    const { error: insertError } = await supabase
      .from("users")
      .insert({
        id: data.user.id,
        email: email.value,
        rol: rol.value,
      });

    if (insertError) {
      console.error(
        "Error al insertar en la tabla users:",
        insertError.message,
      );
      throw insertError;
    }

    await redirectByRole();
  } catch (error) {
    console.error(error);
  } finally {
    loading.value = false;
  }
}
</script>

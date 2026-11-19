<template>
  <div class="auth-container">
    <div class="auth-box">
      <h2>Регистрация</h2>
      
      <form @submit.prevent="handleRegister">
        <!-- Email -->
        <div class="form-group">
          <label>Email</label>
          <input 
            type="email" 
            v-model="email" 
            :class="{ 'error': errors.email }"
            placeholder="example@mail.ru"
          >
          <span v-if="errors.email" class="error-text">{{ errors.email }}</span>
        </div>

        <!-- Имя (только латиница) -->
        <div class="form-group">
          <label>Имя (только латиница)</label>
          <input 
            type="text" 
            v-model="name" 
            :class="{ 'error': errors.name }"
            placeholder="John"
          >
          <span v-if="errors.name" class="error-text">{{ errors.name }}</span>
        </div>

        <!-- Пароль -->
        <div class="form-group">
          <label>Пароль (мин. 8 символов, цифры и спецсимволы)</label>
          <input 
            type="password" 
            v-model="password" 
            :class="{ 'error': errors.password }"
            placeholder="********"
          >
          <span v-if="errors.password" class="error-text">{{ errors.password }}</span>
        </div>

        <button type="submit" class="btn">Зарегистрироваться</button>
      </form>

      <p class="auth-link">
        Уже есть аккаунт? 
        <router-link to="/login">Войти</router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'

const email = ref('')
const name = ref('')
const password = ref('')
const router = useRouter()

// Объект для хранения ошибок
const errors = reactive({
  email: '',
  name: '',
  password: ''
})

const validateForm = () => {
  let isValid = true

  // Сброс ошибок
  errors.email = ''
  errors.name = ''
  errors.password = ''

  // 1. Проверка Email (простая регулярка)
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email.value)) {
    errors.email = 'Введите корректный email'
    isValid = false
  }

  // 2. Проверка Имени (только латиница)
  const nameRegex = /^[A-Za-z]+$/
  if (!nameRegex.test(name.value)) {
    errors.name = 'Имя должно содержать только латинские буквы'
    isValid = false
  }

  // 3. Проверка Пароля (мин 8 символов, цифры и спецсимволы)
  const passRegex = /^(?=.*[0-9])(?=.*[!@#$%^&*])[a-zA-Z0-9!@#$%^&*]{8,}$/
  if (!passRegex.test(password.value)) {
    errors.password = 'Пароль должен быть от 8 символов, содержать цифры и спецсимволы'
    isValid = false
  }

  return isValid
}

const handleRegister = () => {
  if (validateForm()) {
    // Если всё ок — переходим на страницу входа (как в ТЗ)
    console.log('Регистрация успешна:', email.value, name.value)
    router.push('/login')
  }
}
</script>

<style scoped>
/* Копируем стили с LoginView, добавляем стили для ошибок */
.auth-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #121212;
  color: #ffffff;
  font-family: 'Segoe UI', sans-serif;
}

.auth-box {
  background-color: #1e1e1e;
  padding: 40px;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
  width: 100%;
  max-width: 400px;
}

h2 {
  text-align: center;
  margin-bottom: 30px;
  color: #7b2cbf;
}

.form-group {
  margin-bottom: 20px;
}

label {
  display: block;
  margin-bottom: 8px;
  color: #a0a0a0;
  font-size: 0.9rem;
}

input {
  width: 100%;
  padding: 12px;
  background-color: #121212;
  border: 1px solid #333;
  border-radius: 8px;
  color: #fff;
  font-size: 1rem;
  transition: border-color 0.3s;
  box-sizing: border-box; /* Чтобы padding не увеличивал ширину */
}

input:focus {
  outline: none;
  border-color: #7b2cbf;
}

/* Стили для поля с ошибкой */
input.error {
  border-color: #ff4d4d;
  background-color: rgba(255, 77, 77, 0.05);
}

.error-text {
  display: block;
  color: #ff4d4d;
  font-size: 0.8rem;
  margin-top: 5px;
}

.btn {
  width: 100%;
  padding: 14px;
  background: linear-gradient(135deg, #7b2cbf, #9d4edd);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 1.1rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-top: 10px;
}

.btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 15px rgba(123, 44, 191, 0.4);
}

.auth-link {
  text-align: center;
  margin-top: 20px;
  color: #a0a0a0;
  font-size: 0.9rem;
}

.auth-link a {
  color: #7b2cbf;
  text-decoration: none;
  font-weight: 600;
}

.auth-link a:hover {
  text-decoration: underline;
}
</style>
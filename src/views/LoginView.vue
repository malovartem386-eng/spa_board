<template>
  <div class="auth-container">
    <div class="auth-box">
      <h2>Вход в систему</h2>
      
      <form @submit.prevent="handleLogin">
        <div class="form-group">
          <label>Email</label>
          <input 
            type="email" 
            v-model="email" 
            placeholder="example@mail.ru" 
            required
          >
        </div>

        <div class="form-group">
          <label>Пароль</label>
          <input 
            type="password" 
            v-model="password" 
            placeholder="Введите пароль" 
            required
          >
        </div>

        <button type="submit" class="btn">Войти</button>
      </form>

      <p class="auth-link">
        Нет аккаунта? 
        <router-link to="/register">Зарегистрироваться</router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const email = ref('')
const password = ref('')
const router = useRouter()

const handleLogin = () => {
  // Пока просто имитация входа (редирект на доски)
  console.log('Логин:', email.value, 'Пароль:', password.value)
  router.push('/boards') // Переходим на страницу со списком досок
}
</script>

<style scoped>
/* Стили для тёмной темы */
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
  color: #7b2cbf; /* Фиолетовый акцент */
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
}

input:focus {
  outline: none;
  border-color: #7b2cbf;
  box-shadow: 0 0 10px rgba(123, 44, 191, 0.2);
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
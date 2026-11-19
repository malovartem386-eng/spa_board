<template>
  <div class="boards-container">
    <div class="boards-header">
      <h1>Мои доски</h1>
      <button class="btn-create" @click="createBoard">+ Создать доску</button>
    </div>

    <div class="boards-grid">
      <!-- Заглушка для доски 1 -->
      <div class="board-card">
        <div class="board-preview">Превью доски</div>
        <div class="board-info">
          <h3>Тестовая доска</h3>
          <div class="board-actions">
            <button class="btn-like">❤️ 0</button>
            <router-link to="/board/123" class="btn-open">Открыть</router-link>
          </div>
        </div>
      </div>
      <!-- Заглушка для доски 2 -->
      <div class="board-card">
        <div class="board-preview">Превью доски</div>
        <div class="board-info">
          <h3>Публичная доска</h3>
          <div class="board-actions">
            <button class="btn-like">❤️ 5</button>
            <router-link to="/board/456" class="btn-open">Открыть</router-link>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

const createBoard = () => {
  // Пока просто перекидываем на случайную доску (имитация создания)
  const randomId = Math.floor(Math.random() * 1000)
  router.push(`/board/${randomId}`)
}
</script>

<style scoped>
.boards-container {
  padding: 40px;
  background-color: #121212;
  min-height: 100vh;
  color: #fff;
}

.boards-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
}

h1 {
  color: #7b2cbf;
}

.btn-create {
  padding: 10px 20px;
  background: linear-gradient(135deg, #7b2cbf, #9d4edd);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-create:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(123, 44, 191, 0.4);
}

.boards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 20px;
}

.board-card {
  background-color: #1e1e1e;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 10px rgba(0,0,0,0.3);
  transition: transform 0.3s;
}

.board-card:hover {
  transform: translateY(-5px);
}

.board-preview {
  height: 150px;
  background-color: #333;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #666;
}

.board-info {
  padding: 15px;
}

.board-info h3 {
  margin-bottom: 15px;
  font-size: 1.1rem;
}

.board-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.btn-like {
  background: transparent;
  color: #ff4d4d;
  border: 1px solid #ff4d4d;
  padding: 5px 10px;
  border-radius: 5px;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-like:hover {
  background: #ff4d4d;
  color: white;
}

.btn-open {
  color: #7b2cbf;
  text-decoration: none;
  font-weight: 600;
}

.btn-open:hover {
  text-decoration: underline;
}
</style>
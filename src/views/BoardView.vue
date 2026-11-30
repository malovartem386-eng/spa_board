<template>
  <div class="board-page">
        <div class="board-toolbar">
      <h2>Доска: {{ $route.params.hash }}</h2>
      
      <!-- Панель инструментов -->
      <div class="tools">
        <button class="tool-btn" @click="currentTool = 'rect'" :class="{ 'active': currentTool === 'rect' }">⬛</button>
        <button class="tool-btn" @click="currentTool = 'circle'" :class="{ 'active': currentTool === 'circle' }">⚪</button>
        <button class="tool-btn" @click="currentTool = 'line'" :class="{ 'active': currentTool === 'line' }">📏</button>
        <button class="tool-btn" @click="currentTool = 'text'" :class="{ 'active': currentTool === 'text' }">📝</button>
      </div> 
      
      <button class="btn" @click="$router.push('/boards')">← Назад к доскам</button>
    </div>
        <div class="canvas-container">
      <canvas 
        ref="canvasRef" 
        width="1600" 
        height="900" 
        class="board-canvas"
      ></canvas>


      <input 
        v-if="isTyping"
        ref="textInputRef"
        v-model="textValue"
        @keyup.enter="finishText"
        @blur="finishText"
        class="text-input"
        :style="{ top: textPos.y + 'px', left: textPos.x + 'px' }"
        placeholder="Введите текст и нажмите Enter"
      >
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'

const canvasRef = ref(null)
let ctx = null
let socket = null

// Массив для хранения фигур
const shapes = ref([]) 
// Текущий инструмент
const currentTool = ref('rect') 
// Переменные для текста
const isTyping = ref(false)
const textValue = ref('')
const textInputRef = ref(null)
const textPos = ref({ x: 0, y: 0 })

// Переменные для рисования
let isDrawing = false
let startX = 0
let startY = 0

// Переменные для перетаскивания (Drag & Drop)
let isDragging = false      // Тащим ли мы сейчас фигуру
let draggedShape = null     // Какую фигуру тащим
let dragOffsetX = 0         // Смещение курсора относительно фигуры
let dragOffsetY = 0



// 1. ФУНКЦИЯ ОТРИСОВКИ (рисует фон и все фигуры)
const drawAll = () => {
  const canvas = canvasRef.value
  if (!ctx) return

  // Фон
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  
  // Рамка
  ctx.strokeStyle = '#ff4d4d'
  ctx.lineWidth = 4
  ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4)

  // Фигуры из массива
  shapes.value.forEach(shape => {
    ctx.strokeStyle = '#000000'
    ctx.lineWidth = 2
    
    if (shape.type === 'rect') {
      ctx.strokeRect(shape.x, shape.y, shape.w, shape.h)
    } 
    else if (shape.type === 'circle') {
      ctx.beginPath()
      ctx.arc(shape.x, shape.y, shape.r, 0, 2 * Math.PI)
      ctx.stroke()
    }
    else if (shape.type === 'line') {
      ctx.beginPath()
      ctx.moveTo(shape.x1, shape.y1)
      ctx.lineTo(shape.x2, shape.y2)
      ctx.stroke()
    }
        else if (shape.type === 'text') {
      ctx.fillStyle = '#000000'
      ctx.font = '20px sans-serif'
      ctx.fillText(shape.text, shape.x, shape.y)
    }
  })
}
  // Подключаемся к WebSocket серверу
  // Берем ID доски из URL (например, /board/123)
  const boardId = window.location.pathname.split('/').pop()
  socket = new WebSocket(`ws://localhost:8080?board=${boardId}`)

  socket.onmessage = (event) => {
    // Если пришел Blob (бинарные данные), читаем его как текст
    if (event.data instanceof Blob) {
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const data = JSON.parse(reader.result)
          handleIncomingMessage(data)
        } catch (e) {
          console.error('Ошибка парсинга JSON:', e)
        }
      }
      reader.readAsText(event.data)
    } else {
      // Если пришла строка — парсим сразу
      try {
        const data = JSON.parse(event.data)
        handleIncomingMessage(data)
      } catch (e) {
        console.error('Ошибка парсинга JSON:', e)
      }
    }
  }

  socket.onopen = () => {
    console.log('Подключено к WebSocket серверу!')
  }

  const handleIncomingMessage = (data) => {
    if (data.type === 'init') {
      shapes.value = data.shapes
      drawAll()
    }
    else if (data.type === 'add_shape') {
      shapes.value.push(data.shape)
      drawAll()
    }
  }

  // Поиск фигуры под курсором (с конца массива, так как верхние фигуры рисуются последними)
  const getShapeAtPosition = (x, y) => {
    // Проходим по массиву с конца (сверху вниз)
    for (let i = shapes.value.length - 1; i >= 0; i--) {
      const shape = shapes.value[i]
      
      if (shape.type === 'rect') {
        // Проверка попадания в прямоугольник
        if (x >= shape.x && x <= shape.x + shape.w && y >= shape.y && y <= shape.y + shape.h) {
          return shape
        }
      } 
      else if (shape.type === 'circle') {
        // Проверка попадания в круг (теорема Пифагора)
        const dist = Math.sqrt(Math.pow(x - shape.x, 2) + Math.pow(y - shape.y, 2))
        if (dist <= shape.r) return shape
      }
      else if (shape.type === 'text') {
        // Для текста делаем примерную зону (ширина 100, высота 20)
        if (x >= shape.x && x <= shape.x + 100 && y >= shape.y - 20 && y <= shape.y + 10) {
          return shape
        }
      }
      // Линии пока двигать не будем (это сложнее), но ты можешь добавить проверку и для них
    }
    return null
  }

// ==========================================
// ЛОГИКА МЫШИ (Рисование и Перетаскивание)
// ==========================================

// Нажали кнопку мыши
const startDrawing = (e) => {
  const rect = canvasRef.value.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top

  // 1. Проверяем, не кликнули ли мы на существующую фигуру
  const clickedShape = getShapeAtPosition(x, y)

  if (clickedShape) {
    // Если попали — начинаем тащить
    isDragging = true
    draggedShape = clickedShape
    dragOffsetX = x - clickedShape.x
    dragOffsetY = y - clickedShape.y
    canvasRef.value.style.cursor = 'grabbing'
    return 
  }

  // 2. Если пусто — начинаем рисовать новую
  isDrawing = true
  startX = x
  startY = y
}

// Двигаем мышкой
const draw = (e) => {
  const rect = canvasRef.value.getBoundingClientRect()
  const currentX = e.clientX - rect.left
  const currentY = e.clientY - rect.top

  // ЕСЛИ ТАЩИМ ФИГУРУ
  if (isDragging && draggedShape) {
    draggedShape.x = currentX - dragOffsetX
    draggedShape.y = currentY - dragOffsetY
    drawAll()
    return
  }

  // ЕСЛИ РИСУЕМ НОВУЮ
  if (!isDrawing) return

  drawAll() // Перерисовываем фон и старые фигуры
  
  ctx.strokeStyle = '#000000'
  ctx.lineWidth = 2

  if (currentTool.value === 'rect') {
    ctx.strokeRect(startX, startY, currentX - startX, currentY - startY)
  } 
  else if (currentTool.value === 'circle') {
    const radius = Math.sqrt(Math.pow(currentX - startX, 2) + Math.pow(currentY - startY, 2))
    ctx.beginPath()
    ctx.arc(startX, startY, radius, 0, 2 * Math.PI)
    ctx.stroke()
  }
  else if (currentTool.value === 'line') {
    ctx.beginPath()
    ctx.moveTo(startX, startY)
    ctx.lineTo(currentX, currentY)
    ctx.stroke()
  }
}

// Отпустили мышку
const stopDrawing = (e) => {
  // Если перетаскивали — отпускаем
  if (isDragging) {
    isDragging = false
    canvasRef.value.style.cursor = 'crosshair'
    
    // Отправляем обновление на сервер
    if (socket && socket.readyState === WebSocket.OPEN && draggedShape) {
      socket.send(JSON.stringify({ type: 'add_shape', shape: draggedShape }))
    }
    draggedShape = null
    return
  }

  if (!isDrawing) return
  isDrawing = false

  const rect = canvasRef.value.getBoundingClientRect()
  const endX = e.clientX - rect.left
  const endY = e.clientY - rect.top

  const w = endX - startX
  const h = endY - startY

  // Если фигура слишком маленькая — не сохраняем
  if (Math.abs(w) < 5 && Math.abs(h) < 5) return

  // Сохраняем в массив
  if (currentTool.value === 'rect') {
    shapes.value.push({ type: 'rect', x: startX, y: startY, w, h })
  } 
  else if (currentTool.value === 'circle') {
    const radius = Math.sqrt(Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2))
    shapes.value.push({ type: 'circle', x: startX, y: startY, r: radius })
  }
  else if (currentTool.value === 'line') {
    shapes.value.push({ type: 'line', x1: startX, y1: startY, x2: endX, y2: endY })
  }
  else if (currentTool.value === 'text') {
    textPos.value = { x: startX, y: startY }
    isTyping.value = true
    setTimeout(() => {
      if (textInputRef.value) textInputRef.value.focus()
    }, 50)
    return
  }

  // Отправляем на сервер
  if (socket && socket.readyState === WebSocket.OPEN) {
    const newShape = shapes.value[shapes.value.length - 1]
    socket.send(JSON.stringify({ type: 'add_shape', shape: newShape }))
  }

  drawAll()
}

onMounted(() => {
  const canvas = canvasRef.value
  ctx = canvas.getContext('2d')
  
  // Первичная отрисовка
  drawAll()

  // Навешиваем события
  canvas.addEventListener('mousedown', startDrawing)
  canvas.addEventListener('mousemove', draw)
  canvas.addEventListener('mouseup', stopDrawing)
})

const finishText = () => {
  if (!textValue.value.trim()) {
    isTyping.value = false
    textValue.value = ''
    return
  }

  // Сохраняем текст в массив
  shapes.value.push({ 
    type: 'text', 
    x: textPos.value.x, 
    y: textPos.value.y, 
    text: textValue.value 
  })

  isTyping.value = false
  textValue.value = ''
  if (socket && socket.readyState === WebSocket.OPEN) {
    const newShape = shapes.value[shapes.value.length - 1]
    socket.send(JSON.stringify({ type: 'add_shape', shape: newShape }))
  }
  drawAll() // Перерисовываем
}
</script>

<style scoped>
/* Стили для страницы */
.board-page { display: flex; flex-direction: column; height: 100vh; background-color: #121212; color: #fff; }
.board-toolbar { display: flex; justify-content: space-between; align-items: center; padding: 15px 30px; background-color: #1e1e1e; border-bottom: 2px solid #7b2cbf; }
.btn { background-color: transparent; color: #fff; border: 1px solid #7b2cbf; padding: 8px 16px; border-radius: 8px; cursor: pointer; transition: all 0.3s; }
.btn:hover { background-color: #7b2cbf; }
.tools { display: flex; gap: 10px; }
.tool-btn { background-color: #2a2a2a; border: 1px solid #444; color: white; width: 40px; height: 40px; border-radius: 8px; font-size: 1.2rem; cursor: pointer; transition: all 0.2s; display: flex; justify-content: center; align-items: center; }
.tool-btn:hover { background-color: #7b2cbf; border-color: #7b2cbf; }
.canvas-container { flex-grow: 1; overflow: auto; display: flex; justify-content: center; align-items: center; padding: 20px; background-color: #0a0a0a; }
.board-canvas { background-color: white; box-shadow: 0 0 20px rgba(0,0,0,0.5); cursor: crosshair; }
.tool-btn.active {
  background-color: #7b2cbf;
  border-color: #9d4edd;
  box-shadow: 0 0 10px rgba(123, 44, 191, 0.5);
}
.text-input {
  position: absolute;
  background: transparent;
  border: 1px dashed #7b2cbf;
  color: #000;
  font-size: 20px;
  padding: 5px;
  outline: none;
  min-width: 200px;
}
</style>
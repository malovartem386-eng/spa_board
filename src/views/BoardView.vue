<template>
  <div class="board-page">
    <div class="board-toolbar">
      <h2>Доска: {{ $route.params.hash }}</h2>
      
      <div class="tools">
        <button class="tool-btn" :class="{ active: currentTool === 'rect' }" @click="currentTool = 'rect'">⬛</button>
        <button class="tool-btn" :class="{ active: currentTool === 'circle' }" @click="currentTool = 'circle'">⚪</button>
        <button class="tool-btn" :class="{ active: currentTool === 'line' }" @click="currentTool = 'line'">📏</button>
        <button class="tool-btn" :class="{ active: currentTool === 'text' }" @click="currentTool = 'text'">📝</button>
      </div>

      <button class="btn btn-public" @click="makePublic">Сделать публичной</button>
      <button class="btn" @click="$router.push('/boards')">← Назад к доскам</button>
    </div>

    <div class="canvas-container">
      <canvas ref="canvasRef" width="1600" height="900" class="board-canvas"></canvas>
      <input 
        v-if="isTyping" ref="textInputRef" v-model="textValue"
        @keyup.enter="finishText" @blur="finishText" class="text-input"
        :style="{ top: textPos.y + 'px', left: textPos.x + 'px' }"
        placeholder="Введите текст и нажмите Enter"
      >
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'

const canvasRef = ref(null)
const textInputRef = ref(null)
let ctx = null

// Состояние доски
const shapes = ref([]) 
const currentTool = ref('rect') 
const userName = 'Гость_' + Math.floor(Math.random() * 1000) 
const lockedShapes = ref({}) 

// Переменные для рисования
let isDrawing = false
let startX = 0
let startY = 0

// Переменные для перетаскивания
let isDragging = false
let draggedShape = null
let dragOffsetX = 0
let dragOffsetY = 0

// Переменные для текста
const isTyping = ref(false)
const textValue = ref('')
const textPos = ref({ x: 0, y: 0 })
let socket = null

// ==========================================
// ОТРИСОВКА
// ==========================================
const drawAll = () => {
  if (!canvasRef.value || !ctx) return
  const canvas = canvasRef.value
  
  // Фон и рамка
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.strokeStyle = '#ff4d4d'
  ctx.lineWidth = 4
  ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4)

  // Отрисовка фигур
  shapes.value.forEach(shape => {
    ctx.strokeStyle = '#000000'
    ctx.lineWidth = 2
    ctx.fillStyle = '#000000'
    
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
      ctx.font = '20px sans-serif'
      ctx.fillText(shape.text, shape.x, shape.y)
    }

    // Отрисовка фокуса
    const owner = lockedShapes.value[String(shape.id)]
    if (owner) {
      ctx.fillStyle = '#ff4d4d'
      ctx.font = '14px sans-serif'
      const labelY = shape.type === 'line' ? shape.y1 - 10 : shape.y - 10
      ctx.fillText(owner, shape.x, labelY) 
      
      ctx.strokeStyle = '#ff4d4d'
      ctx.setLineDash([5, 5])
      
      if (shape.type === 'rect') {
        ctx.strokeRect(shape.x - 5, shape.y - 5, shape.w + 10, shape.h + 10)
      } else if (shape.type === 'circle') {
        ctx.beginPath()
        ctx.arc(shape.x, shape.y, shape.r + 5, 0, 2 * Math.PI)
        ctx.stroke()
      } else if (shape.type === 'text') {
        ctx.strokeRect(shape.x - 5, shape.y - 25, 110, 35)
      } else if (shape.type === 'line') {
        ctx.beginPath()
        ctx.moveTo(shape.x1 - 5, shape.y1 - 5)
        ctx.lineTo(shape.x2 + 5, shape.y2 + 5)
        ctx.stroke()
      }
      ctx.setLineDash([]) 
    }
  })
}

// Поиск фигуры под курсором
const getShapeAtPosition = (x, y) => {
  for (let i = shapes.value.length - 1; i >= 0; i--) {
    const shape = shapes.value[i]
    if (shape.type === 'rect') {
      if (x >= shape.x && x <= shape.x + shape.w && y >= shape.y && y <= shape.y + shape.h) return shape
    } 
    else if (shape.type === 'circle') {
      const dist = Math.sqrt(Math.pow(x - shape.x, 2) + Math.pow(y - shape.y, 2))
      if (dist <= shape.r) return shape
    }
    else if (shape.type === 'text') {
      if (x >= shape.x && x <= shape.x + 100 && y >= shape.y - 20 && y <= shape.y + 10) return shape
    }
  }
  return null
}

// ==========================================
// СОБЫТИЯ МЫШИ
// ==========================================
const startDrawing = (e) => {
  const rect = canvasRef.value.getBoundingClientRect()
  const scaleX = canvasRef.value.width / rect.width
  const scaleY = canvasRef.value.height / rect.height
  const x = (e.clientX - rect.left) * scaleX
  const y = (e.clientY - rect.top) * scaleY

  const clickedShape = getShapeAtPosition(x, y)

  if (clickedShape) {
    if (lockedShapes.value[String(clickedShape.id)] && lockedShapes.value[String(clickedShape.id)] !== userName) {
      alert(`Фигура занята пользователем ${lockedShapes.value[String(clickedShape.id)]}`)
      return 
    }

    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'lock_shape', shapeId: clickedShape.id, userName: userName }))
    }

    isDragging = true
    draggedShape = clickedShape
    dragOffsetX = x - clickedShape.x
    dragOffsetY = y - clickedShape.y
    canvasRef.value.style.cursor = 'grabbing'
    return 
  }

  isDrawing = true
  startX = x
  startY = y
}

const draw = (e) => {
  const rect = canvasRef.value.getBoundingClientRect()
  const scaleX = canvasRef.value.width / rect.width
  const scaleY = canvasRef.value.height / rect.height
  const currentX = (e.clientX - rect.left) * scaleX
  const currentY = (e.clientY - rect.top) * scaleY

  if (isDragging && draggedShape) {
    draggedShape.x = currentX - dragOffsetX
    draggedShape.y = currentY - dragOffsetY
    drawAll()
    return
  }

  if (!isDrawing) return
  drawAll() 
  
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

const stopDrawing = (e) => {
  if (isDragging) {
    isDragging = false
    canvasRef.value.style.cursor = 'crosshair'
    if (socket && socket.readyState === WebSocket.OPEN && draggedShape) {
      socket.send(JSON.stringify({ type: 'update_shape', shape: draggedShape }))
      socket.send(JSON.stringify({ type: 'unlock_shape', shapeId: draggedShape.id }))
    }
    draggedShape = null
    return
  }

  if (!isDrawing) return
  isDrawing = false

  const rect = canvasRef.value.getBoundingClientRect()
  const scaleX = canvasRef.value.width / rect.width
  const scaleY = canvasRef.value.height / rect.height
  const endX = (e.clientX - rect.left) * scaleX
  const endY = (e.clientY - rect.top) * scaleY
  const w = endX - startX
  const h = endY - startY

  if (Math.abs(w) < 5 && Math.abs(h) < 5 && currentTool.value !== 'text') return

  let newShape = null
  const uniqueId = Date.now() + Math.random() + Math.random() 

  if (currentTool.value === 'rect') {
    newShape = { id: uniqueId, type: 'rect', x: startX, y: startY, w, h }
  } 
  else if (currentTool.value === 'circle') {
    const radius = Math.sqrt(Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2))
    newShape = { id: uniqueId, type: 'circle', x: startX, y: startY, r: radius }
  }
  else if (currentTool.value === 'line') {
    newShape = { id: uniqueId, type: 'line', x1: startX, y1: startY, x2: endX, y2: endY }
  }
  else if (currentTool.value === 'text') {
    textPos.value = { x: startX, y: startY }
    isTyping.value = true
    setTimeout(() => {
      if (textInputRef.value) textInputRef.value.focus()
    }, 50)
    return
  }

  if (newShape) {
    shapes.value.push(newShape)
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'add_shape', shape: newShape }))
    }
  }
  drawAll()
}

const finishText = () => {
  if (!textValue.value.trim()) {
    isTyping.value = false
    textValue.value = ''
    return
  }
  const newShape = { id: Date.now() + Math.random(), type: 'text', x: textPos.value.x, y: textPos.value.y, text: textValue.value }
  shapes.value.push(newShape)
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ type: 'add_shape', shape: newShape }))
  }
  isTyping.value = false
  textValue.value = ''
  drawAll()
}

const makePublic = () => {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ type: 'make_public' }))
  }
}

// ==========================================
// ОБРАБОТКА СООБЩЕНИЙ
// ==========================================
const handleIncomingMessage = (data) => {
  if (data.type === 'init') {
    shapes.value = data.shapes
    drawAll()
  }
  else if (data.type === 'add_shape') {
    shapes.value.push(data.shape)
    drawAll()
  }
  else if (data.type === 'update_shape') {
    const index = shapes.value.findIndex(s => s.id === data.shape.id)
    if (index !== -1) {
      shapes.value[index] = data.shape
      drawAll()
    }
  }
  else if (data.type === 'public_link') {
    alert('Публичная ссылка: ' + window.location.origin + '/board/' + data.hash)
  }
  else if (data.type === 'shape_locked') {
    const newLocks = { ...lockedShapes.value }
    newLocks[String(data.shapeId)] = data.owner
    lockedShapes.value = newLocks
    nextTick(() => drawAll())
  }
  else if (data.type === 'shape_unlocked') {
    const newLocks = { ...lockedShapes.value }
    delete newLocks[String(data.shapeId)]
    lockedShapes.value = newLocks
    nextTick(() => drawAll())
  }
  else if (data.type === 'lock_denied') {
    alert(`Фигура уже редактируется пользователем ${data.owner}`)
  }
}

onMounted(() => {
  const canvas = canvasRef.value
  ctx = canvas.getContext('2d')
  drawAll()

  canvas.addEventListener('mousedown', startDrawing)
  canvas.addEventListener('mousemove', draw)
  canvas.addEventListener('mouseup', stopDrawing)

  const boardId = window.location.pathname.split('/').pop()
  socket = new WebSocket(`ws://localhost:8080?board=${boardId}`)

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)
      handleIncomingMessage(data)
    } catch (e) {
      console.error('Ошибка парсинга JSON:', e)
    }
  }
  socket.onopen = () => console.log('Подключено к WebSocket серверу!')
})
</script>

<style scoped>
.board-page { display: flex; flex-direction: column; height: 100vh; background-color: #121212; color: #fff; }
.board-toolbar { display: flex; justify-content: space-between; align-items: center; padding: 15px 30px; background-color: #1e1e1e; border-bottom: 2px solid #7b2cbf; }
.btn { background-color: transparent; color: #fff; border: 1px solid #7b2cbf; padding: 8px 16px; border-radius: 8px; cursor: pointer; transition: all 0.3s; }
.btn:hover { background-color: #7b2cbf; }
.btn-public { background-color: #7b2cbf; border-color: #7b2cbf; }
.btn-public:hover { background-color: #9d4edd; }
.tools { display: flex; gap: 10px; }
.tool-btn { background-color: #2a2a2a; border: 1px solid #444; color: white; width: 40px; height: 40px; border-radius: 8px; font-size: 1.2rem; cursor: pointer; transition: all 0.2s; display: flex; justify-content: center; align-items: center; }
.tool-btn:hover, .tool-btn.active { background-color: #7b2cbf; border-color: #7b2cbf; }
.canvas-container { flex-grow: 1; overflow: auto; display: flex; justify-content: center; align-items: center; padding: 20px; background-color: #0a0a0a; position: relative; }
.board-canvas { background-color: white; box-shadow: 0 0 20px rgba(0,0,0,0.5); cursor: crosshair; }
.text-input { position: absolute; background: transparent; border: 1px dashed #7b2cbf; color: #000; font-size: 20px; padding: 5px; outline: none; min-width: 200px; z-index: 10; }
</style>
import { WebSocketServer } from 'ws';

const wss = new WebSocketServer({ port: 8080 });

// Хранилище для досок (в памяти)
const boards = {}; 

wss.on('connection', (ws, req) => {
  // Получаем ID доски из URL (например, ws://localhost:8080?board=123)
  const url = new URL(req.url, 'http://localhost');
  const boardId = url.searchParams.get('board');

  if (!boardId) {
    ws.close();
    return;
  }

  // Если доски еще нет, создаем для нее пустой массив фигур
  if (!boards[boardId]) {
    boards[boardId] = [];
  } else {
    // Если доска уже есть, отправляем новому пользователю все нарисованные фигуры
    ws.send(JSON.stringify({ type: 'init', shapes: boards[boardId] }));
  }

  console.log(`Пользователь подключился к доске ${boardId}`);

  // Когда приходит сообщение от одного клиента
  ws.on('message', (message) => {
    const data = JSON.parse(message);

    // Если пришла новая фигура — сохраняем её и рассылаем всем
    if (data.type === 'add_shape') {
      boards[boardId].push(data.shape);
      broadcast(boardId, message, ws);
    }
  });

  // Рассылка сообщения всем, кроме отправителя
  const broadcast = (boardId, message, sender) => {
    wss.clients.forEach((client) => {
      if (client !== sender && client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  };
});

console.log('WebSocket сервер запущен на ws://localhost:8080');
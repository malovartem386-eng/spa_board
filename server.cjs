const WebSocket = require('ws');
const fs = require('fs');
const path = require('path');

const wss = new WebSocket.Server({ port: 8080 });
const DB_FILE = path.join(__dirname, 'boards.json');

let boards = {};
const shapeLocks = {}; 

if (fs.existsSync(DB_FILE)) {
  const data = fs.readFileSync(DB_FILE, 'utf-8');
  boards = JSON.parse(data);
}

const saveBoards = () => {
  fs.writeFileSync(DB_FILE, JSON.stringify(boards, null, 2));
};

// ВОТ ЗДЕСЬ НАЧИНАЕТСЯ БЛОК ПОДКЛЮЧЕНИЯ
wss.on('connection', (ws, req) => {
  const url = new URL(req.url, 'http://localhost');
  const boardId = url.searchParams.get('board');

  if (!boardId) {
    ws.close();
    return;
  }

  if (!boards[boardId]) {
    boards[boardId] = { shapes: [], isPublic: false, hash: null };
    saveBoards();
  }

  // Эта строка должна быть ВНУТРИ connection
  ws.send(JSON.stringify({ type: 'init', shapes: boards[boardId].shapes }));

  ws.on('message', (message) => {
    const data = JSON.parse(message);

    if (data.type === 'add_shape') {
      boards[boardId].shapes.push(data.shape);
      saveBoards();
      broadcast(boardId, message, ws);
    }
    else if (data.type === 'update_shape') {
      const index = boards[boardId].shapes.findIndex(s => s.id === data.shape.id);
      if (index !== -1) {
        boards[boardId].shapes[index] = data.shape;
        saveBoards();
        broadcast(boardId, message, ws);
      }
    }
    else if (data.type === 'make_public') {
      const hash = Math.random().toString(36).substring(2, 8);
      boards[boardId].isPublic = true;
      boards[boardId].hash = hash;
      saveBoards();
      ws.send(JSON.stringify({ type: 'public_link', hash }));
    }
    else if (data.type === 'lock_shape') {
      const shapeId = data.shapeId;
      if (shapeLocks[shapeId]) {
        ws.send(String(JSON.stringify({ type: 'lock_denied', shapeId: shapeId, owner: shapeLocks[shapeId] })));
      } else {
        shapeLocks[shapeId] = data.userName;
        broadcast(boardId, JSON.stringify({ type: 'shape_locked', shapeId: shapeId, owner: data.userName }), ws);
      }
    }
    else if (data.type === 'unlock_shape') {
      const shapeId = data.shapeId;
      delete shapeLocks[shapeId];
      broadcast(boardId, JSON.stringify({ type: 'shape_unlocked', shapeId: shapeId }), ws);
    }
  });

  const broadcast = (boardId, message, sender) => {
    wss.clients.forEach((client) => {
      if (client !== sender && client.readyState === WebSocket.OPEN) {
        client.send(String(message));
      }
    });
  };
}); 

console.log('WebSocket сервер запущен на ws://localhost:8080');
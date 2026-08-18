const boardService = require('../services/boardService');

function roomFor(boardId) {
  return `board:${boardId}`;
}

function registerBoardSockets(io) {
  io.on('connection', (socket) => {
    let currentBoardId = null;

    socket.on('board:join', ({ boardId }) => {
      if (!boardId) return;
      if (currentBoardId) leaveCurrentRoom();
      currentBoardId = boardId;
      socket.join(roomFor(boardId));
      broadcastPresence(boardId);
    });

    socket.on('board:leave', () => {
      leaveCurrentRoom();
    });

    function leaveCurrentRoom() {
      if (!currentBoardId) return;
      const boardId = currentBoardId;
      socket.leave(roomFor(boardId));
      currentBoardId = null;
      // Room membership updates synchronously on leave, so this reflects
      // the count *after* this socket has left.
      broadcastPresence(boardId);
    }

    function broadcastPresence(boardId) {
      const room = io.sockets.adapter.rooms.get(roomFor(boardId));
      const count = room ? room.size : 0;
      io.to(roomFor(boardId)).emit('presence:update', { count });
    }

    // ---- Columns --------------------------------------------------------

    socket.on('column:create', async ({ boardId, title }, ack) => {
      try {
        const column = await boardService.createColumn({ boardId, title });
        const payload = { column: { ...column.toObject(), cards: [] } };
        io.to(roomFor(boardId)).emit('column:created', payload);
        ack && ack({ ok: true, column: payload.column });
      } catch (err) {
        ack && ack({ ok: false, error: err.message });
      }
    });

    socket.on('column:rename', async ({ boardId, columnId, title }, ack) => {
      try {
        const column = await boardService.renameColumn({ columnId, title });
        io.to(roomFor(boardId)).emit('column:renamed', { columnId, title: column.title });
        ack && ack({ ok: true });
      } catch (err) {
        ack && ack({ ok: false, error: err.message });
      }
    });

    socket.on('column:delete', async ({ boardId, columnId }, ack) => {
      try {
        const { deletedCardIds } = await boardService.deleteColumn({ columnId });
        io.to(roomFor(boardId)).emit('column:deleted', { columnId, deletedCardIds });
        ack && ack({ ok: true });
      } catch (err) {
        ack && ack({ ok: false, error: err.message });
      }
    });

    socket.on('column:move', async ({ boardId, columnId, prevColumnId, nextColumnId }, ack) => {
      try {
        const column = await boardService.moveColumn({ columnId, prevColumnId, nextColumnId });
        io.to(roomFor(boardId)).emit('column:moved', { columnId, order: column.order });
        ack && ack({ ok: true, order: column.order });
      } catch (err) {
        ack && ack({ ok: false, error: err.message });
      }
    });

    // ---- Cards ------------------------------------------------------------

    socket.on('card:create', async ({ boardId, columnId, title, description }, ack) => {
      try {
        const card = await boardService.createCard({ boardId, columnId, title, description });
        io.to(roomFor(boardId)).emit('card:created', { card });
        ack && ack({ ok: true, card });
      } catch (err) {
        ack && ack({ ok: false, error: err.message });
      }
    });

    socket.on('card:update', async ({ boardId, cardId, title, description, labels }, ack) => {
      try {
        const card = await boardService.updateCard({ cardId, title, description, labels });
        io.to(roomFor(boardId)).emit('card:updated', { card });
        ack && ack({ ok: true, card });
      } catch (err) {
        ack && ack({ ok: false, error: err.message });
      }
    });

    socket.on('card:delete', async ({ boardId, cardId }, ack) => {
      try {
        await boardService.deleteCard({ cardId });
        io.to(roomFor(boardId)).emit('card:deleted', { cardId });
        ack && ack({ ok: true });
      } catch (err) {
        ack && ack({ ok: false, error: err.message });
      }
    });

    // The headline feature: dragging a card between/within columns and
    // having every other connected client see it move instantly.
    socket.on('card:move', async ({ boardId, cardId, toColumnId, prevCardId, nextCardId }, ack) => {
      try {
        const card = await boardService.moveCard({ cardId, toColumnId, prevCardId, nextCardId });
        io.to(roomFor(boardId)).emit('card:moved', {
          cardId,
          toColumnId: card.columnId,
          order: card.order,
        });
        ack && ack({ ok: true, order: card.order });
      } catch (err) {
        ack && ack({ ok: false, error: err.message });
      }
    });

    socket.on('disconnect', () => {
      leaveCurrentRoom();
    });
  });
}

module.exports = registerBoardSockets;

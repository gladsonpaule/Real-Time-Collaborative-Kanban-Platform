import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core';
import { arrayMove, SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable';

import Column from './Column.jsx';
import CardItem from './Card.jsx';
import AddColumnForm from './AddColumnForm.jsx';
import CardModal from './CardModal.jsx';
import { socket } from '../socket.js';
import { getFullBoard } from '../api.js';

function findColumnIndexByCardId(columns, cardId) {
  return columns.findIndex((col) => col.cards.some((c) => c._id === cardId));
}

function findColumnIndexById(columns, columnId) {
  return columns.findIndex((col) => col._id === columnId);
}

export default function Board({ boardId, boardTitle, presenceCount }) {
  const [columns, setColumns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCard, setActiveCard] = useState(null);
  const [activeColumn, setActiveColumn] = useState(null);
  const [openCard, setOpenCard] = useState(null);

  // Tracks the pre-drag snapshot so we can diff at dragEnd and only emit
  // a socket event (and compute neighbor ids) when something really moved.
  const dragStartSnapshot = useRef(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  // ---- Initial load + join the board's real-time room --------------------

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getFullBoard(boardId).then((data) => {
      if (cancelled) return;
      setColumns(data.columns.map((c) => ({ ...c, cards: [...c.cards].sort((a, b) => a.order - b.order) })));
      setLoading(false);
    });

    socket.emit('board:join', { boardId });
    return () => {
      cancelled = true;
      socket.emit('board:leave');
    };
  }, [boardId]);

  // ---- Real-time listeners: apply remote changes from other clients ------

  useEffect(() => {
    function onColumnCreated({ column }) {
      setColumns((prev) =>
        prev.some((c) => c._id === column._id)
          ? prev
          : [...prev, { ...column, cards: [] }].sort((a, b) => a.order - b.order)
      );
    }
    function onColumnRenamed({ columnId, title }) {
      setColumns((prev) => prev.map((c) => (c._id === columnId ? { ...c, title } : c)));
    }
    function onColumnDeleted({ columnId }) {
      setColumns((prev) => prev.filter((c) => c._id !== columnId));
    }
    function onColumnMoved({ columnId, order }) {
      setColumns((prev) =>
        prev.map((c) => (c._id === columnId ? { ...c, order } : c)).sort((a, b) => a.order - b.order)
      );
    }
    function onCardCreated({ card }) {
      setColumns((prev) =>
        prev.map((col) => {
          if (col._id !== card.columnId) return col;
          if (col.cards.some((c) => c._id === card._id)) return col;
          return { ...col, cards: [...col.cards, card].sort((a, b) => a.order - b.order) };
        })
      );
    }
    function onCardUpdated({ card }) {
      setColumns((prev) =>
        prev.map((col) =>
          col._id !== card.columnId
            ? col
            : { ...col, cards: col.cards.map((c) => (c._id === card._id ? { ...c, ...card } : c)) }
        )
      );
    }
    function onCardDeleted({ cardId }) {
      setColumns((prev) => prev.map((col) => ({ ...col, cards: col.cards.filter((c) => c._id !== cardId) })));
    }
    function onCardMoved({ cardId, toColumnId, order }) {
      setColumns((prev) => {
        let moved = null;
        const stripped = prev.map((col) => {
          const found = col.cards.find((c) => c._id === cardId);
          if (found) moved = found;
          return { ...col, cards: col.cards.filter((c) => c._id !== cardId) };
        });
        if (!moved) return prev;
        return stripped.map((col) =>
          col._id !== toColumnId
            ? col
            : {
                ...col,
                cards: [...col.cards, { ...moved, columnId: toColumnId, order }].sort(
                  (a, b) => a.order - b.order
                ),
              }
        );
      });
    }

    socket.on('column:created', onColumnCreated);
    socket.on('column:renamed', onColumnRenamed);
    socket.on('column:deleted', onColumnDeleted);
    socket.on('column:moved', onColumnMoved);
    socket.on('card:created', onCardCreated);
    socket.on('card:updated', onCardUpdated);
    socket.on('card:deleted', onCardDeleted);
    socket.on('card:moved', onCardMoved);

    return () => {
      socket.off('column:created', onColumnCreated);
      socket.off('column:renamed', onColumnRenamed);
      socket.off('column:deleted', onColumnDeleted);
      socket.off('column:moved', onColumnMoved);
      socket.off('card:created', onCardCreated);
      socket.off('card:updated', onCardUpdated);
      socket.off('card:deleted', onCardDeleted);
      socket.off('card:moved', onCardMoved);
    };
  }, [boardId]);

  // ---- Mutations (optimistic local update + socket emit) -----------------

  function handleAddColumn(title) {
    socket.emit('column:create', { boardId, title });
  }
  function handleRenameColumn(columnId, title) {
    setColumns((prev) => prev.map((c) => (c._id === columnId ? { ...c, title } : c)));
    socket.emit('column:rename', { boardId, columnId, title });
  }
  function handleDeleteColumn(columnId) {
    setColumns((prev) => prev.filter((c) => c._id !== columnId));
    socket.emit('column:delete', { boardId, columnId });
  }
  function handleAddCard(columnId, title) {
    socket.emit('card:create', { boardId, columnId, title });
  }
  function handleSaveCard(cardId, updates) {
    setColumns((prev) =>
      prev.map((col) => ({
        ...col,
        cards: col.cards.map((c) => (c._id === cardId ? { ...c, ...updates } : c)),
      }))
    );
    socket.emit('card:update', { boardId, cardId, ...updates });
  }
  function handleDeleteCard(cardId) {
    setColumns((prev) => prev.map((col) => ({ ...col, cards: col.cards.filter((c) => c._id !== cardId) })));
    socket.emit('card:delete', { boardId, cardId });
  }

  // ---- Drag and drop -------------------------------------------------------

  function handleDragStart(event) {
    const { active } = event;
    dragStartSnapshot.current = columns;
    if (active.data.current?.type === 'column') {
      setActiveColumn(columns.find((c) => c._id === active.id) || null);
    } else {
      const colIdx = findColumnIndexByCardId(columns, active.id);
      if (colIdx !== -1) setActiveCard(columns[colIdx].cards.find((c) => c._id === active.id));
    }
  }

  // Live-move a card between columns as the user drags over a different
  // column, so the board feels responsive (Trello-style) before drop.
  function handleDragOver(event) {
    const { active, over } = event;
    if (!over || active.data.current?.type !== 'card') return;

    const activeId = active.id;
    const overId = over.id;
    if (activeId === overId) return;

    setColumns((prev) => {
      const fromColIdx = findColumnIndexByCardId(prev, activeId);
      if (fromColIdx === -1) return prev;

      let toColIdx;
      let overIsCard = false;
      const overCardColIdx = findColumnIndexByCardId(prev, overId);
      if (overCardColIdx !== -1) {
        toColIdx = overCardColIdx;
        overIsCard = true;
      } else {
        toColIdx = findColumnIndexById(prev, over.data.current?.columnId || overId);
      }
      if (toColIdx === -1 || fromColIdx === toColIdx) return prev;

      const next = prev.map((col) => ({ ...col, cards: [...col.cards] }));
      const fromCards = next[fromColIdx].cards;
      const activeIdx = fromCards.findIndex((c) => c._id === activeId);
      const [movedCard] = fromCards.splice(activeIdx, 1);
      movedCard.columnId = next[toColIdx]._id;

      const toCards = next[toColIdx].cards;
      const overIdx = overIsCard ? toCards.findIndex((c) => c._id === overId) : toCards.length;
      toCards.splice(overIdx === -1 ? toCards.length : overIdx, 0, movedCard);

      return next;
    });
  }

  function handleDragEnd(event) {
    const { active, over } = event;
    const before = dragStartSnapshot.current;
    dragStartSnapshot.current = null;
    setActiveCard(null);
    setActiveColumn(null);
    if (!over || !before) return;

    if (active.data.current?.type === 'column') {
      if (active.id === over.id) return;
      setColumns((prev) => {
        const oldIndex = prev.findIndex((c) => c._id === active.id);
        const newIndex = prev.findIndex((c) => c._id === over.id);
        if (oldIndex === -1 || newIndex === -1) return prev;
        const reordered = arrayMove(prev, oldIndex, newIndex);
        const prevCol = reordered[newIndex - 1];
        const nextCol = reordered[newIndex + 1];
        socket.emit('column:move', {
          boardId,
          columnId: active.id,
          prevColumnId: prevCol ? prevCol._id : null,
          nextColumnId: nextCol ? nextCol._id : null,
        });
        return reordered;
      });
      return;
    }

    // Card drag end: onDragOver already placed the card in its final
    // column; here we just finalize in-column ordering and persist.
    setColumns((prev) => {
      const colIdx = findColumnIndexByCardId(prev, active.id);
      if (colIdx === -1) return prev;

      const cards = [...prev[colIdx].cards];
      const oldIndex = cards.findIndex((c) => c._id === active.id);
      const overCardIdx = cards.findIndex((c) => c._id === over.id);
      const newIndex = overCardIdx !== -1 ? overCardIdx : cards.length - 1;

      const reorderedCards = oldIndex !== newIndex ? arrayMove(cards, oldIndex, newIndex) : cards;
      const finalIndex = reorderedCards.findIndex((c) => c._id === active.id);
      const prevCard = reorderedCards[finalIndex - 1];
      const nextCard = reorderedCards[finalIndex + 1];

      socket.emit('card:move', {
        boardId,
        cardId: active.id,
        toColumnId: prev[colIdx]._id,
        prevCardId: prevCard ? prevCard._id : null,
        nextCardId: nextCard ? nextCard._id : null,
      });

      const next = [...prev];
      next[colIdx] = { ...next[colIdx], cards: reorderedCards };
      return next;
    });
  }

  const columnIds = useMemo(() => columns.map((c) => c._id), [columns]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-ink/40 text-sm">
        Loading board…
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between px-6 py-4 border-b border-line bg-surface">
        <div>
          <h1 className="font-display text-xl font-semibold tracking-tight">{boardTitle}</h1>
          <p className="text-xs text-ink/40 mt-0.5">Drag cards between columns — changes sync live.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-live/10 px-3 py-1.5 text-xs font-medium text-live">
          <span className="h-2 w-2 rounded-full bg-live animate-pulse" />
          {presenceCount} connected
        </div>
      </header>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="flex-1 overflow-x-auto scroll-thin px-6 py-5">
          <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
            <div className="flex h-full items-start gap-4">
              {columns.map((column) => (
                <Column
                  key={column._id}
                  column={column}
                  onOpenCard={setOpenCard}
                  onAddCard={handleAddCard}
                  onRename={handleRenameColumn}
                  onDelete={handleDeleteColumn}
                />
              ))}
              <AddColumnForm onAdd={handleAddColumn} />
            </div>
          </SortableContext>
        </div>

        <DragOverlay>
          {activeCard && (
            <div className="w-72 rotate-2">
              <CardItem card={activeCard} onOpen={() => {}} />
            </div>
          )}
          {activeColumn && (
            <div className="w-72 rounded-column border border-line bg-canvas shadow-card-hover px-3 py-3">
              <p className="font-display text-sm font-semibold">{activeColumn.title}</p>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {openCard && (
        <CardModal
          card={openCard}
          onClose={() => setOpenCard(null)}
          onSave={handleSaveCard}
          onDelete={handleDeleteCard}
        />
      )}
    </div>
  );
}

import React, { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import CardItem from './Card.jsx';

export default function Column({ column, onOpenCard, onAddCard, onRename, onDelete }) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(column.title);
  const [addingCard, setAddingCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState('');

  const {
    attributes,
    listeners,
    setNodeRef: setSortableRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: column._id, data: { type: 'column' } });

  // Separate droppable so an empty column (or the space below the last
  // card) is still a valid drop target for cards.
  const { setNodeRef: setDroppableRef } = useDroppable({
    id: `column-drop-${column._id}`,
    data: { type: 'column', columnId: column._id },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const cardIds = column.cards.map((c) => c._id);

  function submitTitle() {
    const trimmed = titleDraft.trim();
    setEditingTitle(false);
    if (trimmed && trimmed !== column.title) onRename(column._id, trimmed);
    else setTitleDraft(column.title);
  }

  function submitNewCard(e) {
    e.preventDefault();
    const trimmed = newCardTitle.trim();
    if (!trimmed) return;
    onAddCard(column._id, trimmed);
    setNewCardTitle('');
    setAddingCard(false);
  }

  return (
    <div
      ref={setSortableRef}
      style={style}
      className="flex w-72 shrink-0 flex-col rounded-column bg-canvas/60 border border-line shadow-column max-h-full"
    >
      <div
        {...attributes}
        {...listeners}
        className="flex items-center justify-between px-3 py-3 cursor-grab active:cursor-grabbing"
      >
        {editingTitle ? (
          <input
            autoFocus
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={submitTitle}
            onKeyDown={(e) => e.key === 'Enter' && submitTitle()}
            className="w-full rounded-md border border-brand/40 bg-surface px-2 py-1 text-sm font-semibold font-display outline-none"
            onPointerDown={(e) => e.stopPropagation()}
          />
        ) : (
          <h3
            onClick={(e) => {
              e.stopPropagation();
              setEditingTitle(true);
            }}
            className="font-display font-semibold text-sm tracking-tight text-ink flex items-center gap-2"
          >
            {column.title}
            <span className="text-xs font-body font-normal text-ink/40">{column.cards.length}</span>
          </h3>
        )}
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            if (confirm(`Delete column "${column.title}" and all its cards?`)) onDelete(column._id);
          }}
          className="text-ink/30 hover:text-red-500 text-lg leading-none px-1"
          aria-label="Delete column"
        >
          ×
        </button>
      </div>

      <div ref={setDroppableRef} className="flex-1 overflow-y-auto scroll-thin px-2 pb-2 space-y-2 min-h-[40px]">
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
          {column.cards.map((card) => (
            <CardItem key={card._id} card={card} onOpen={onOpenCard} />
          ))}
        </SortableContext>
      </div>

      <div className="px-2 pb-3 pt-1">
        {addingCard ? (
          <form onSubmit={submitNewCard} className="space-y-2">
            <textarea
              autoFocus
              value={newCardTitle}
              onChange={(e) => setNewCardTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  submitNewCard(e);
                }
                if (e.key === 'Escape') setAddingCard(false);
              }}
              placeholder="Card title..."
              rows={2}
              className="w-full resize-none rounded-card border border-line bg-surface px-2 py-2 text-sm outline-none focus:border-brand"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark"
              >
                Add card
              </button>
              <button
                type="button"
                onClick={() => setAddingCard(false)}
                className="text-xs text-ink/50 hover:text-ink"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button
            onClick={() => setAddingCard(true)}
            className="w-full rounded-card px-2 py-2 text-left text-sm text-ink/50 hover:bg-surface hover:text-ink transition-colors"
          >
            + Add a card
          </button>
        )}
      </div>
    </div>
  );
}

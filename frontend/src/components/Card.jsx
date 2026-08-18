import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const LABEL_COLORS = {
  bug: 'bg-red-100 text-red-700',
  feature: 'bg-brand-light text-brand-dark',
  design: 'bg-amber-light text-amber-600',
  urgent: 'bg-red-100 text-red-700',
};

export default function CardItem({ card, onOpen }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card._id,
    data: { type: 'card', columnId: card.columnId },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onOpen(card)}
      className="group cursor-grab active:cursor-grabbing rounded-card bg-surface p-3 shadow-card hover:shadow-card-hover transition-shadow border border-transparent hover:border-line"
    >
      {card.labels?.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1">
          {card.labels.map((label) => (
            <span
              key={label}
              className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                LABEL_COLORS[label] || 'bg-line text-ink/70'
              }`}
            >
              {label}
            </span>
          ))}
        </div>
      )}
      <p className="text-sm font-medium text-ink leading-snug">{card.title}</p>
      {card.description && (
        <p className="mt-1 text-xs text-ink/50 line-clamp-2">{card.description}</p>
      )}
    </div>
  );
}

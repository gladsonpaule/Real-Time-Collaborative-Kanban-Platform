import React, { useState } from 'react';

const ALL_LABELS = ['bug', 'feature', 'design', 'urgent'];

export default function CardModal({ card, onClose, onSave, onDelete }) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description || '');
  const [labels, setLabels] = useState(card.labels || []);

  function toggleLabel(label) {
    setLabels((prev) => (prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]));
  }

  function save() {
    onSave(card._id, { title: title.trim() || card.title, description, labels });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-column bg-surface p-5 shadow-card-hover"
      >
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full font-display text-lg font-semibold outline-none border-b border-transparent focus:border-brand pb-1"
        />

        <div className="mt-4">
          <label className="text-xs font-semibold uppercase tracking-wide text-ink/40">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder="Add more detail..."
            className="mt-1 w-full resize-none rounded-card border border-line bg-canvas/40 px-3 py-2 text-sm outline-none focus:border-brand"
          />
        </div>

        <div className="mt-4">
          <label className="text-xs font-semibold uppercase tracking-wide text-ink/40">Labels</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {ALL_LABELS.map((label) => (
              <button
                key={label}
                onClick={() => toggleLabel(label)}
                className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                  labels.includes(label)
                    ? 'bg-brand text-white border-brand'
                    : 'border-line text-ink/60 hover:border-brand'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={() => {
              onDelete(card._id);
              onClose();
            }}
            className="text-sm font-medium text-red-500 hover:text-red-600"
          >
            Delete card
          </button>
          <div className="flex gap-2">
            <button onClick={onClose} className="rounded-md px-3 py-1.5 text-sm text-ink/60 hover:text-ink">
              Cancel
            </button>
            <button
              onClick={save}
              className="rounded-md bg-brand px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-dark"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

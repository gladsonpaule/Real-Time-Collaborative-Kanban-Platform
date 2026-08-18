import React, { useState } from 'react';

export default function AddColumnForm({ onAdd }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');

  function submit(e) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setTitle('');
    setOpen(false);
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-72 shrink-0 rounded-column border border-dashed border-line px-4 py-3 text-left text-sm font-medium text-ink/50 hover:border-brand hover:text-brand transition-colors"
      >
        + Add column
      </button>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="w-72 shrink-0 rounded-column border border-line bg-canvas/60 shadow-column p-3 space-y-2"
    >
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        placeholder="Column name..."
        className="w-full rounded-md border border-line bg-surface px-2 py-1.5 text-sm outline-none focus:border-brand"
      />
      <div className="flex items-center gap-2">
        <button
          type="submit"
          className="rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark"
        >
          Add column
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-ink/50 hover:text-ink">
          Cancel
        </button>
      </div>
    </form>
  );
}

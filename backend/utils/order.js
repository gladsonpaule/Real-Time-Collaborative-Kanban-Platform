// Fractional-index ordering: computes an order value that sits between two
// neighbors so a drag-and-drop move only ever touches the ONE moved
// document, never its siblings. This is what makes real-time reordering
// cheap and race-free across multiple connected clients.
const GAP = 1000;

function orderBetween(prevOrder, nextOrder) {
  const hasPrev = typeof prevOrder === 'number' && Number.isFinite(prevOrder);
  const hasNext = typeof nextOrder === 'number' && Number.isFinite(nextOrder);

  if (!hasPrev && !hasNext) return 0;
  if (!hasPrev) return nextOrder - GAP;
  if (!hasNext) return prevOrder + GAP;
  return (prevOrder + nextOrder) / 2;
}

module.exports = { orderBetween, GAP };

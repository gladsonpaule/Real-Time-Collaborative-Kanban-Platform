const Column = require('../models/Column');
const Card = require('../models/Card');
const { orderBetween } = require('../utils/order');

// ---- Columns ----------------------------------------------------------

async function createColumn({ boardId, title }) {
  const last = await Column.findOne({ boardId }).sort({ order: -1 });
  const order = orderBetween(last ? last.order : undefined, undefined);
  const column = await Column.create({ boardId, title: title.trim(), order });
  return column;
}

async function renameColumn({ columnId, title }) {
  const column = await Column.findByIdAndUpdate(
    columnId,
    { title: title.trim() },
    { new: true }
  );
  if (!column) throw new Error('Column not found');
  return column;
}

async function deleteColumn({ columnId }) {
  const column = await Column.findByIdAndDelete(columnId);
  if (!column) throw new Error('Column not found');
  const deletedCardIds = (await Card.find({ columnId }).select('_id')).map((c) => String(c._id));
  await Card.deleteMany({ columnId });
  return { column, deletedCardIds };
}

// Reorders a column among its siblings on the same board.
async function moveColumn({ columnId, prevColumnId, nextColumnId }) {
  const [prev, next] = await Promise.all([
    prevColumnId ? Column.findById(prevColumnId) : null,
    nextColumnId ? Column.findById(nextColumnId) : null,
  ]);
  const order = orderBetween(prev ? prev.order : undefined, next ? next.order : undefined);
  const column = await Column.findByIdAndUpdate(columnId, { order }, { new: true });
  if (!column) throw new Error('Column not found');
  return column;
}

// ---- Cards --------------------------------------------------------------

async function createCard({ boardId, columnId, title, description }) {
  const last = await Card.findOne({ columnId }).sort({ order: -1 });
  const order = orderBetween(last ? last.order : undefined, undefined);
  const card = await Card.create({
    boardId,
    columnId,
    title: title.trim(),
    description: (description || '').trim(),
    order,
  });
  return card;
}

async function updateCard({ cardId, title, description, labels }) {
  const update = {};
  if (typeof title === 'string') update.title = title.trim();
  if (typeof description === 'string') update.description = description.trim();
  if (Array.isArray(labels)) update.labels = labels;

  const card = await Card.findByIdAndUpdate(cardId, update, { new: true });
  if (!card) throw new Error('Card not found');
  return card;
}

async function deleteCard({ cardId }) {
  const card = await Card.findByIdAndDelete(cardId);
  if (!card) throw new Error('Card not found');
  return card;
}

// Moves a card to (possibly) a new column and a new position within it.
async function moveCard({ cardId, toColumnId, prevCardId, nextCardId }) {
  const [prev, next] = await Promise.all([
    prevCardId ? Card.findById(prevCardId) : null,
    nextCardId ? Card.findById(nextCardId) : null,
  ]);
  const order = orderBetween(prev ? prev.order : undefined, next ? next.order : undefined);

  const card = await Card.findByIdAndUpdate(
    cardId,
    { columnId: toColumnId, order },
    { new: true }
  );
  if (!card) throw new Error('Card not found');
  return card;
}

module.exports = {
  createColumn,
  renameColumn,
  deleteColumn,
  moveColumn,
  createCard,
  updateCard,
  deleteCard,
  moveCard,
};

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Board = require('./models/Board');
const Column = require('./models/Column');
const Card = require('./models/Card');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/kanban';

async function seed() {
  await connectDB(MONGODB_URI);

  const board = await Board.create({ title: 'Product Launch' });

  const columnDefs = [
    { title: 'Backlog', order: 0 },
    { title: 'In Progress', order: 1000 },
    { title: 'Review', order: 2000 },
    { title: 'Done', order: 3000 },
  ];

  const columns = await Column.insertMany(
    columnDefs.map((c) => ({ ...c, boardId: board._id }))
  );

  const cardDefs = [
    { columnTitle: 'Backlog', title: 'Design onboarding flow', description: 'Sketch the first-run experience.' },
    { columnTitle: 'Backlog', title: 'Research competitor pricing' },
    { columnTitle: 'In Progress', title: 'Build drag-and-drop board', description: 'dnd-kit + optimistic updates.' },
    { columnTitle: 'Review', title: 'API rate limiting' },
    { columnTitle: 'Done', title: 'Set up CI pipeline' },
  ];

  const byTitle = Object.fromEntries(columns.map((c) => [c.title, c]));

  const cards = cardDefs.map((c, i) => ({
    boardId: board._id,
    columnId: byTitle[c.columnTitle]._id,
    title: c.title,
    description: c.description || '',
    order: i * 1000,
  }));

  await Card.insertMany(cards);

  console.log(`Seeded board "${board.title}" (id: ${board._id})`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});

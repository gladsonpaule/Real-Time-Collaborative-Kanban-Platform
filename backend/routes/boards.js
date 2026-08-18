const express = require('express');
const Board = require('../models/Board');
const Column = require('../models/Column');
const Card = require('../models/Card');

const router = express.Router();

// GET /api/boards - list all boards (id + title only)
router.get('/', async (req, res) => {
  const boards = await Board.find().sort({ createdAt: 1 }).select('title createdAt');
  res.json(boards);
});

// POST /api/boards - create a new board
router.post('/', async (req, res) => {
  const title = (req.body.title || 'Untitled Board').trim();
  const board = await Board.create({ title });
  res.status(201).json(board);
});

// GET /api/boards/:id/full - board + its columns + cards, nested and sorted
router.get('/:id/full', async (req, res) => {
  const { id } = req.params;

  const board = await Board.findById(id);
  if (!board) return res.status(404).json({ error: 'Board not found' });

  const [columns, cards] = await Promise.all([
    Column.find({ boardId: id }).sort({ order: 1 }),
    Card.find({ boardId: id }).sort({ order: 1 }),
  ]);

  const cardsByColumn = {};
  for (const card of cards) {
    const key = String(card.columnId);
    if (!cardsByColumn[key]) cardsByColumn[key] = [];
    cardsByColumn[key].push(card);
  }

  const nested = columns.map((col) => ({
    ...col.toObject(),
    cards: cardsByColumn[String(col._id)] || [],
  }));

  res.json({ board, columns: nested });
});

module.exports = router;

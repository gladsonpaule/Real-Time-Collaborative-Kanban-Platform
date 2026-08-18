const mongoose = require('mongoose');

const BoardSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, default: 'Untitled Board' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Board', BoardSchema);

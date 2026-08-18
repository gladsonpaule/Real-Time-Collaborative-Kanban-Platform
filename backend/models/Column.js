const mongoose = require('mongoose');

const ColumnSchema = new mongoose.Schema(
  {
    boardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    title: { type: String, required: true, trim: true },
    // Fractional ordering: lets us reorder a column without rewriting every sibling's order.
    order: { type: Number, required: true },
  },
  { timestamps: true }
);

ColumnSchema.index({ boardId: 1, order: 1 });

module.exports = mongoose.model('Column', ColumnSchema);

const mongoose = require('mongoose');

const CardSchema = new mongoose.Schema(
  {
    boardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    columnId: { type: mongoose.Schema.Types.ObjectId, ref: 'Column', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    // Fractional ordering within a column.
    order: { type: Number, required: true },
    labels: { type: [String], default: [] },
  },
  { timestamps: true }
);

CardSchema.index({ columnId: 1, order: 1 });

module.exports = mongoose.model('Card', CardSchema);

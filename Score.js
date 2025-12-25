const mongoose = require('mongoose');

const scoreSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 50
  },
  score: {
    type: Number,
    required: true,
    min: 0,
    max: 1000000 // Reasonable max score limit
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for efficient leaderboard queries
scoreSchema.index({ score: -1, date: -1 });

module.exports = mongoose.model('Score', scoreSchema);

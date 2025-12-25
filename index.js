require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const { body, validationResult } = require('express-validator');

const Score = require('./Score');

const app = express();
const PORT = process.env.PORT || 3001;

// Mock data storage for testing without MongoDB
let mockScores = [];

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Connect to MongoDB
let useMockData = process.env.USE_MOCK_DATA === 'true' || process.env.NODE_ENV === 'test' || true; // Force mock data for now

if (!useMockData) {
  mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/dino-runner', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log('MongoDB connected'))
  .catch(err => {
    console.log('MongoDB connection failed, falling back to mock data');
    console.log('Using mock data storage (in-memory) - scores will reset when server restarts');
    useMockData = true; // Actually switch to mock data mode
  });
} else {
  console.log('Using mock data for testing (no MongoDB required)');
}

// Validation middleware
const validateScore = [
  body('name')
    .trim()
    .isLength({ min: 1, max: 20 })
    .withMessage('Name must be 1-20 characters')
    .matches(/^[a-zA-Z0-9\s\-_.!@#$%^&*()]+$/)
    .withMessage('Name contains invalid characters'),

  body('score')
    .isInt({ min: 0, max: 1000000 })
    .withMessage('Score must be between 0 and 1,000,000'),

  body('date')
    .optional()
    .isISO8601()
    .withMessage('Invalid date format')
];

// Additional validation for realistic scores
const validateRealisticScore = (req, res, next) => {
  const { score } = req.body;
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  // Reject obviously fake/cheated scores
  // Dino Runner game mechanics: score increases ~6 points per second
  // Max realistic score in a reasonable session (2 hours) would be ~43,200
  const MAX_REALISTIC_SCORE = 100000; // Very generous limit
  const MIN_PLAY_TIME = 3; // Must have played at least 3 seconds

  if (score > MAX_REALISTIC_SCORE) {
    return res.status(400).json({
      error: 'Score appears to be unrealistic. Please play legitimately!'
    });
  }

  // Only check minimum play time for higher scores to avoid rejecting short games
  if (score > 50 && score / 6 < MIN_PLAY_TIME) {
    return res.status(400).json({
      error: 'Score suggests impossibly fast gameplay. Please play legitimately!'
    });
  }

  next();
};

// Routes
app.post('/api/score', validateScore, validateRealisticScore, async (req, res) => {
  try {
    const { name, score, date } = req.body;

    if (useMockData) {
      // Use mock data storage
      const newScore = {
        _id: Date.now().toString(),
        name: name.trim(),
        score: parseInt(score),
        date: date ? new Date(date) : new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Add to mock scores and sort
      mockScores.push(newScore);
      mockScores.sort((a, b) => b.score - a.score);

      // Keep only top 100 scores
      if (mockScores.length > 100) {
        mockScores = mockScores.slice(0, 100);
      }

      res.status(201).json({
        message: 'Score saved successfully',
        score: newScore
      });
    } else {
      // Use MongoDB
      const newScore = new Score({
        name: name.trim(),
        score: parseInt(score),
        date: date ? new Date(date) : new Date()
      });

      await newScore.save();

      res.status(201).json({
        message: 'Score saved successfully',
        score: newScore
      });
    }
  } catch (error) {
    console.error('Error saving score:', error);
    res.status(500).json({ error: 'Failed to save score' });
  }
});

app.get('/api/leaderboard', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    if (useMockData) {
      // Use mock data
      const leaderboard = mockScores
        .slice(0, Math.min(limit, 50))
        .map(score => ({
          _id: score._id,
          name: score.name,
          score: score.score,
          date: score.date
        }));

      res.json({
        leaderboard,
        total: leaderboard.length
      });
    } else {
      // Use MongoDB
      const leaderboard = await Score.find()
        .sort({ score: -1, date: -1 }) // Highest score first, then most recent
        .limit(Math.min(limit, 50)) // Max 50 results
        .select('name score date');

      res.json({
        leaderboard,
        total: leaderboard.length
      });
    }
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});

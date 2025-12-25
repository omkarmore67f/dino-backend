# Dino Runner Backend API

A Node.js Express API for the Dino Runner game with leaderboard functionality.

## Features

- **POST /api/score**: Save player scores to MongoDB
- **GET /api/leaderboard**: Retrieve top 10 scores
- Input validation and anti-cheat measures
- CORS enabled for frontend integration

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up MongoDB:**
   - Install MongoDB locally, or
   - Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas)

3. **Environment variables:**
   Create a `.env` file in the backend directory:
   ```
   MONGODB_URI=mongodb://localhost:27017/dino-runner
   PORT=3001
   ```

4. **Start the server:**
   ```bash
   npm start
   ```
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

## API Endpoints

### POST /api/score
Save a player's score.

**Request Body:**
```json
{
  "name": "PlayerName",
  "score": 1250,
  "date": "2025-12-25T10:30:00.000Z" // optional, defaults to now
}
```

**Response:**
```json
{
  "message": "Score saved successfully",
  "score": {
    "_id": "...",
    "name": "PlayerName",
    "score": 1250,
    "date": "2025-12-25T10:30:00.000Z",
    "createdAt": "2025-12-25T10:30:00.000Z",
    "updatedAt": "2025-12-25T10:30:00.000Z"
  }
}
```

### GET /api/leaderboard
Get top scores.

**Query Parameters:**
- `limit` (optional): Number of scores to return (default: 10, max: 50)

**Response:**
```json
{
  "leaderboard": [
    {
      "_id": "...",
      "name": "TopPlayer",
      "score": 5000,
      "date": "2025-12-25T10:30:00.000Z"
    }
  ],
  "total": 1
}
```

### GET /api/health
Health check endpoint.

## Validation & Anti-Cheat

The API includes several validation measures:

- **Name validation**: 1-50 characters, alphanumeric + spaces/hyphens/underscores
- **Score validation**: 0-1,000,000 range
- **Realistic score checks**:
  - Maximum score limit (50,000) to prevent obvious cheating
  - Minimum play time validation (must play at least 10 seconds for high scores)
- **Date validation**: ISO 8601 format

## Technologies

- **Express.js**: Web framework
- **MongoDB/Mongoose**: Database and ODM
- **express-validator**: Input validation
- **CORS**: Cross-origin resource sharing
- **Helmet**: Security middleware

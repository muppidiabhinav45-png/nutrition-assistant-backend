# Nutrition Assistant Backend

REST API backend for the Nutrition Assistant application.

The backend provides user authentication, nutrition profiles, USDA food analysis, food logging, and personalized dashboard summaries.

## Features

- User registration and login
- JWT authentication
- Password hashing with bcrypt
- Nutrition profile management
- Personalized calorie targets
- Personalized protein targets
- USDA FoodData Central integration
- Intelligent food search and ranking
- Alternative food candidate selection
- Food quantity conversion
- Nutrition calculation
- Daily food logging
- Food entry deletion
- Daily nutrition summaries
- MongoDB data storage
- Environment-based CORS configuration

## Technologies

- Node.js
- Express
- MongoDB
- Mongoose
- JSON Web Token
- bcryptjs
- Axios
- USDA FoodData Central API

## Project Structure

    backend/
    +-- config/
    +-- controllers/
    +-- middleware/
    +-- models/
    +-- routes/
    +-- services/
    +-- .env.example
    +-- .gitignore
    +-- package.json
    +-- server.js

## Environment Variables

Create a `.env` file in the backend directory.

Use `.env.example` as the template:

    PORT=5000
    MONGO_URI=your_mongodb_connection_string
    JWT_SECRET=your_secure_jwt_secret
    USDA_API_KEY=your_usda_fooddata_central_api_key
    CLIENT_URL=http://localhost:5173

Never commit the real `.env` file.

## Installation

Install dependencies:

    npm install

## Development

Start the development server:

    npm run dev

## Production

Start the production server:

    npm start

## API Base URL

Local development:

    http://localhost:5000/api

## Main API Routes

### Authentication

    POST /api/auth/register
    POST /api/auth/login

### Profile

    GET /api/profile
    POST /api/profile

### Food

    POST /api/food/analyze
    POST /api/food/analyze-selected
    POST /api/food
    GET /api/food/today
    DELETE /api/food/:id

### Dashboard

    GET /api/dashboard/summary

## Food Analysis Flow

1. The user enters a food name and quantity.
2. The backend searches USDA FoodData Central.
3. Search results are ranked using food identity, preparation method, food type, and USDA data quality.
4. Ambiguous searches return alternative candidates.
5. The user can confirm the correct USDA food.
6. Nutrition values are calculated using the entered quantity.
7. The confirmed food can be saved to the daily food log.

## Security

- Passwords are hashed before storage.
- Protected API routes require JWT authentication.
- Secrets are stored in environment variables.
- `.env` is excluded from Git.
- Production frontend origins can be configured with `CLIENT_URL`.

## Current Status

The core Nutrition Assistant MVP backend is functional and tested.

Main flows completed:

- Authentication
- Nutrition profiles
- USDA food analysis
- Food candidate confirmation
- Quantity conversion
- Nutrition calculation
- Food logging
- Food deletion
- Dashboard summary calculation

## License

ISC

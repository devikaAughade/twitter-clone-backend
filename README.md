
# Twitter Clone Backend

A RESTful backend application that replicates core Twitter functionalities, developed using Node.js, Express.js, and SQLite.

## Project Overview

This project implements backend APIs for user authentication, tweet management, following users, likes, and replies.

It uses JWT authentication to secure protected routes and bcrypt to hash user passwords.

## Technologies Used

- Node.js
- Express.js
- SQLite
- SQL
- JSON Web Token (JWT)
- bcrypt

## Features

### Authentication
- User registration
- User login
- Password hashing using bcrypt
- JWT-based authentication middleware

### User and Social Features
- View tweets from followed users
- View following and followers lists
- Retrieve tweets posted by the logged-in user

### Tweet Management
- Create tweets
- Retrieve individual tweets
- Delete own tweets
- Retrieve tweet likes and replies
- Display likes and replies counts

### Authorization
- Protected API routes
- Validate access to tweets
- Restrict deletion to the tweet owner

## Database Structure

The application uses SQLite with five tables:

- user
- follower
- tweet
- reply
- like

## Installation and Setup

1. Clone the repository:

   git clone https://github.com/devikaAughade/twitter-clone-backend.git

2. Navigate to the project directory:

   cd twitter-clone-backend

3. Install dependencies:

   npm install

4. Start the application:

   node app.js

The server runs on port 3000.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /register/ | Register a user |
| POST | /login/ | Login |
| GET | /user/tweets/feed/ | Get tweets from followed users |
| GET | /user/following/ | Get following list |
| GET | /user/followers/ | Get followers list |
| GET | /tweets/:tweetId/ | Get tweet details |
| GET | /tweets/:tweetId/likes/ | Get tweet likes |
| GET | /tweets/:tweetId/replies/ | Get tweet replies |
| GET | /user/tweets/ | Get user's tweets |
| POST | /user/tweets/ | Create a tweet |
| DELETE | /tweets/:tweetId/ | Delete own tweet |

## Key Learning Outcomes

- Building REST APIs using Express.js
- Writing SQL queries and JOIN operations
- Implementing authentication and authorization
- Working with relational databases
- Handling asynchronous operations in Node.js

## Author

Devika Aughade
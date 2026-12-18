require('dotenv').config()
const express = require('express')
const app = express()
app.use(express.json())

const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')

const path = require('path')
const dbpath = path.join(__dirname, 'twitterClone.db')

const {open} = require('sqlite')
const sqlite3 = require('sqlite3')

const JWT_SECRET = process.env.JWT_SECRET

let db = null

const initializeDBandServer = async () => {
  try {
    db = await open({
      filename: dbpath,
      driver: sqlite3.Database,
    })

    app.listen(3000, () => {
      console.log('server is running at http://localhost:3000/')
    })
  } catch (error) {
    console.log(error.message)
  }
}

// API-1: Register

app.post('/register/', async (request, response) => {
  const {username, password, name, gender} = request.body

  const query = `
    SELECT *
    FROM user
    WHERE username = ?;
  `

  const dbuser = await db.get(query, [username])

  if (dbuser === undefined) {
    if (password.length < 5) {
      response.status(400)
      response.send('Password is too short')
    } else {
      const hashedPassword = await bcrypt.hash(password, 10)

      const newUserQuery = `
        INSERT INTO user (username, password, name, gender)
        VALUES (?, ?, ?, ?);
      `

      await db.run(newUserQuery, [username, hashedPassword, name, gender])

      response.status(200)
      response.send('User created successfully')
    }
  } else {
    response.status(400)
    response.send('User already exists')
  }
})

// API-2: Login

app.post('/login/', async (request, response) => {
  const {username, password} = request.body

  const query = `
    SELECT *
    FROM user
    WHERE username = ?;
  `

  const dbuser = await db.get(query, [username])

  if (dbuser !== undefined) {
    const isPasswordCorrect = await bcrypt.compare(password, dbuser.password)

    if (isPasswordCorrect) {
      const payload = {username: username}
      const jwtToken = jwt.sign(payload, JWT_SECRET)

      response.send({jwtToken})
    } else {
      response.status(400)
      response.send('Invalid password')
    }
  } else {
    response.status(400)
    response.send('Invalid user')
  }
})

// AUTHENTICATION

const AuthenticateServer = (request, response, next) => {
  const authHeader = request.headers.authorization

  if (authHeader === undefined) {
    response.status(401)
    response.send('Invalid JWT Token')
  } else {
    const jwtToken = authHeader.split(' ')[1]

    if (jwtToken === undefined) {
      response.status(401)
      response.send('Invalid JWT Token')
    } else {
      jwt.verify(jwtToken, JWT_SECRET, (error, payload) => {
        if (error) {
          response.status(401)
          response.send('Invalid JWT Token')
        } else {
          request.username = payload.username
          next()
        }
      })
    }
  }
}

// API-3: Get tweets feed

app.get('/user/tweets/feed/', AuthenticateServer, async (request, response) => {
  const {username} = request

  const getUserIdQuery = `
    SELECT user_id
    FROM user
    WHERE username = ?;
  `

  const userDetails = await db.get(getUserIdQuery, [username])
  const userId = userDetails.user_id

  const query = `
    SELECT
      user.username,
      tweet.tweet,
      tweet.date_time AS dateTime
    FROM follower
    INNER JOIN user
    ON follower.following_user_id = user.user_id
    INNER JOIN tweet
    ON user.user_id = tweet.user_id
    WHERE follower.follower_user_id = ?
    ORDER BY tweet.date_time DESC
    LIMIT 4;
  `

  const dbResponse = await db.all(query, [userId])
  response.send(dbResponse)
})

// API-4: Get following users

app.get('/user/following/', AuthenticateServer, async (request, response) => {
  const {username} = request

  const getUserIdQuery = `
    SELECT user_id
    FROM user
    WHERE username = ?;
  `

  const userDetails = await db.get(getUserIdQuery, [username])
  const userId = userDetails.user_id

  const query = `
    SELECT
      user.name AS name
    FROM follower
    INNER JOIN user
    ON follower.following_user_id = user.user_id
    WHERE follower.follower_user_id = ?;
  `

  const dbResponse = await db.all(query, [userId])
  response.send(dbResponse)
})

// API-5: Get followers

app.get('/user/followers/', AuthenticateServer, async (request, response) => {
  const {username} = request

  const getUserIdQuery = `
    SELECT user_id
    FROM user
    WHERE username = ?;
  `

  const userDetails = await db.get(getUserIdQuery, [username])
  const userId = userDetails.user_id

  const query = `
    SELECT
      user.name AS name
    FROM follower
    INNER JOIN user
    ON follower.follower_user_id = user.user_id
    WHERE follower.following_user_id = ?;
  `

  const dbResponse = await db.all(query, [userId])
  response.send(dbResponse)
})

// API-6: Get a particular tweet

app.get('/tweets/:tweetId/', AuthenticateServer, async (request, response) => {
  const {tweetId} = request.params
  const {username} = request

  const userQuery = `
    SELECT user_id
    FROM user
    WHERE username = ?;
  `

  const userDetails = await db.get(userQuery, [username])
  const userId = userDetails.user_id

  // Step 1: Check authorization

  const authorizationQuery = `
    SELECT *
    FROM tweet
    INNER JOIN follower
    ON tweet.user_id = follower.following_user_id
    WHERE tweet.tweet_id = ?
    AND follower.follower_user_id = ?;
  `

  const authorizationResult = await db.get(authorizationQuery, [
    tweetId,
    userId,
  ])

  if (authorizationResult === undefined) {
    response.status(401)
    response.send('Invalid Request')
  } else {
    // Step 2: Get tweet details

    const tweetQuery = `
      SELECT
        tweet,
        date_time AS dateTime,
        (SELECT COUNT(*)
         FROM "like"
         WHERE "like".tweet_id = tweet.tweet_id) AS likes,
        (SELECT COUNT(*)
         FROM reply
         WHERE reply.tweet_id = tweet.tweet_id) AS replies
      FROM tweet
      WHERE tweet_id = ?;
    `

    const tweetDetails = await db.get(tweetQuery, [tweetId])
    response.send(tweetDetails)
  }
})

// API-7: Get users who liked a tweet

app.get(
  '/tweets/:tweetId/likes/',
  AuthenticateServer,
  async (request, response) => {
    const {tweetId} = request.params
    const {username} = request

    // Step 1: Get logged-in user's ID

    const userQuery = `
      SELECT user_id
      FROM user
      WHERE username = ?;
    `

    const userDetails = await db.get(userQuery, [username])
    const userId = userDetails.user_id

    // Step 2: Check authorization

    const authorizationQuery = `
      SELECT *
      FROM tweet
      INNER JOIN follower
      ON tweet.user_id = follower.following_user_id
      WHERE tweet.tweet_id = ?
      AND follower.follower_user_id = ?;
    `

    const authorizationResult = await db.get(authorizationQuery, [
      tweetId,
      userId,
    ])

    if (authorizationResult === undefined) {
      response.status(401)
      response.send('Invalid Request')
    } else {
      // Step 3: Get usernames of people who liked the tweet

      const likesQuery = `
        SELECT user.username
        FROM "like"
        INNER JOIN user
        ON "like".user_id = user.user_id
        WHERE "like".tweet_id = ?;
      `

      const likes = await db.all(likesQuery, [tweetId])

      // Step 4: Return usernames

      response.send({
        likes: likes.map(each => each.username),
      })
    }
  },
)

// API-8: Get replies of a tweet

app.get(
  '/tweets/:tweetId/replies/',
  AuthenticateServer,
  async (request, response) => {
    const {tweetId} = request.params
    const {username} = request

    // Get logged-in user's ID

    const userQuery = `
      SELECT user_id
      FROM user
      WHERE username = ?;
    `

    const userDetails = await db.get(userQuery, [username])
    const userId = userDetails.user_id

    // Check authorization

    const authorizationQuery = `
      SELECT *
      FROM tweet
      INNER JOIN follower
      ON tweet.user_id = follower.following_user_id
      WHERE tweet.tweet_id = ?
      AND follower.follower_user_id = ?;
    `

    const authorizationResult = await db.get(authorizationQuery, [
      tweetId,
      userId,
    ])

    if (authorizationResult === undefined) {
      response.status(401)
      response.send('Invalid Request')
    } else {
      // Get replies

      const repliesQuery = `
        SELECT
          user.name AS name,
          reply.reply AS reply
        FROM reply
        INNER JOIN user
        ON reply.user_id = user.user_id
        WHERE reply.tweet_id = ?;
      `

      const dbResponse = await db.all(repliesQuery, [tweetId])

      response.send({replies: dbResponse})
    }
  },
)

// API-9: Get logged-in user's tweets

app.get('/user/tweets/', AuthenticateServer, async (request, response) => {
  const {username} = request

  // Step 1: Get logged-in user's ID

  const userQuery = `
    SELECT user_id
    FROM user
    WHERE username = ?;
  `

  const userDetails = await db.get(userQuery, [username])
  const userId = userDetails.user_id

  // Step 2: Get all tweets of that user

  const tweetsQuery = `
    SELECT
      tweet,
      (SELECT COUNT(*)
       FROM "like"
       WHERE "like".tweet_id = tweet.tweet_id) AS likes,
      (SELECT COUNT(*)
       FROM reply
       WHERE reply.tweet_id = tweet.tweet_id) AS replies,
      date_time AS dateTime
    FROM tweet
    WHERE tweet.user_id = ?;
  `

  const dbResponse = await db.all(tweetsQuery, [userId])
  response.send(dbResponse)
})

// API-10: Create a tweet

app.post('/user/tweets/', AuthenticateServer, async (request, response) => {
  const {username} = request
  const {tweet} = request.body

  // Step 1: Get logged-in user's ID

  const userQuery = `
    SELECT user_id
    FROM user
    WHERE username = ?;
  `

  const userDetails = await db.get(userQuery, [username])
  const userId = userDetails.user_id

  // Step 2: Insert the new tweet

  const insertQuery = `
    INSERT INTO tweet (tweet, user_id, date_time)
    VALUES (?, ?, datetime('now'));
  `

  await db.run(insertQuery, [tweet, userId])

  response.send('Created a Tweet')
})

// API-11: Delete a tweet

app.delete(
  '/tweets/:tweetId/',
  AuthenticateServer,
  async (request, response) => {
    const {tweetId} = request.params
    const {username} = request

    // Step 1: Get logged-in user's ID

    const userQuery = `
      SELECT user_id
      FROM user
      WHERE username = ?;
    `

    const userDetails = await db.get(userQuery, [username])
    const userId = userDetails.user_id

    // Step 2: Check whether the tweet belongs to the user

    const checkTweetQuery = `
      SELECT *
      FROM tweet
      WHERE tweet_id = ?
      AND user_id = ?;
    `

    const tweetDetails = await db.get(checkTweetQuery, [tweetId, userId])

    if (tweetDetails === undefined) {
      response.status(401)
      response.send('Invalid Request')
    } else {
      // Step 3: Delete the tweet

      const deleteQuery = `
        DELETE FROM tweet
        WHERE tweet_id = ?
        AND user_id = ?;
      `

      await db.run(deleteQuery, [tweetId, userId])

      response.send('Tweet Removed')
    }
  },
)

initializeDBandServer()

module.exports = app

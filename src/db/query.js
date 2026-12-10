import pool from "./pool.js";
import { BadRequest } from "../errors.js";
import argon2id from "argon2";

async function getUser(userId) {
  try {
    if (!userId) return null;
    const { rows } = await pool.query(
      `
      SELECT * FROM users 
      JOIN roles ON users.role_id = roles.role_id 
      WHERE user_id = $1
    `,
      [userId],
    );

    return rows[0];
  } catch {
    throw new BadRequest("Failed to get user");
  }
}

async function getMessages() {
  try {
    const { rows } = await pool.query(
      `
      SELECT message_id, title, first_name, last_name, username, message, sent_at FROM messages 
      JOIN users ON users.user_id = messages.user_id ORDER BY sent_at
    `,
    );
    return rows;
  } catch {
    throw new BadRequest("Failed to get messages");
  }
}

async function insertMessage(newMessage) {
  try {
    await pool.query(
      "INSERT INTO messages (user_id, title, message) VALUES ($1, $2, $3)",
      [newMessage.id, newMessage.title, newMessage.newMessage],
    );
  } catch {
    throw new BadRequest("Failed to send message");
  }
}

async function getMessageById(msgId) {
  try {
    const { rows } = await pool.query(
      "SELECT title FROM messages WHERE message_id = $1 LIMIT 1",
      [msgId],
    );
    return rows[0];
  } catch {
    throw new BadRequest("Failed to get message");
  }
}

async function deleteMessageDB(msgId) {
  try {
    await pool.query("DELETE FROM messages WHERE message_id = $1", [msgId]);
  } catch {
    throw new BadRequest("Failed to delete message");
  }
}

async function checkUsername(username) {
  try {
    const { rows } = await pool.query(
      "SELECT username FROM users WHERE username = $1",
      [username],
    );

    if (rows.length === 0) return true;
    return false;
  } catch {
    throw new BadRequest("Failed to get users");
  }
}

async function getTotalUsers() {
  try {
    const { rows } = await pool.query("SELECT COUNT(user_id) FROM users");
    return rows[0];
  } catch {
    throw new BadRequest("Failed to fetch total users");
  }
}
async function createNewUser(username, fname, lname, password) {
  try {
    const totalUsers = await getTotalUsers();
    if (totalUsers.count <= 0) {
      await pool.query(
        "INSERT INTO users (username, first_name, last_name, role_id, password_hash) VALUES ($1, $2, $3, 3, $4)",
        [username, fname, lname, await hashPassword(password)],
      );
    } else {
      await pool.query(
        "INSERT INTO users (username, first_name, last_name, role_id, password_hash) VALUES ($1, $2, $3, 1, $4)",
        [username, fname, lname, await hashPassword(password)],
      );
    }
  } catch {
    throw new BadRequest("Failed to create account");
  }
}

async function hashPassword(password) {
  return await argon2id.hash(password);
}

async function getUserByUsername(username) {
  const { rows } = await pool.query("SELECT * FROM users WHERE username = $1", [
    username,
  ]);

  return rows[0];
}

async function updateUserRoleToMember(userId) {
  try {
    await pool.query("UPDATE users SET role_id = 2 WHERE user_id = $1", [
      userId,
    ]);
  } catch {
    throw new BadRequest("Failed to join the board");
  }
}

export {
  getUser,
  getMessages,
  insertMessage,
  getMessageById,
  deleteMessageDB,
  checkUsername,
  createNewUser,
  getUserByUsername,
  updateUserRoleToMember,
};

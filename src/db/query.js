import pool from "./pool.js";
import argon2id from "argon2";

async function getUser(userId) {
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
}

async function getMessages() {
  const { rows } = await pool.query(
    `
      SELECT message_id, title, first_name, last_name, username, message, sent_at FROM messages 
      JOIN users ON users.user_id = messages.user_id ORDER BY sent_at
    `,
  );
  return rows;
}

async function insertMessage(newMessage) {
  await pool.query(
    "INSERT INTO messages (user_id, title, message) VALUES ($1, $2, $3)",
    [newMessage.id, newMessage.title, newMessage.newMessage],
  );
}

async function getMessageById(msgId) {
  const { rows } = await pool.query(
    "SELECT title FROM messages WHERE message_id = $1 LIMIT 1",
    [msgId],
  );
  return rows[0];
}

async function deleteMessageDB(msgId) {
  await pool.query("DELETE FROM messages WHERE message_id = $1", [msgId]);
}

async function checkUsername(username) {
  const { rows } = await pool.query(
    "SELECT username FROM users WHERE username = $1",
    [username],
  );

  if (rows.length === 0) return true;
  return false;
}

async function getTotalUsers() {
  const { rows } = await pool.query("SELECT COUNT(user_id) FROM users");
  return rows[0];
}
async function createNewUser(username, fname, lname, password) {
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
  await pool.query("UPDATE users SET role_id = 2 WHERE user_id = $1", [userId]);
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

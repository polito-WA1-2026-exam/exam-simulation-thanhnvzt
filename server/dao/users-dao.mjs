import { get } from '../db/db.mjs';

export function toSafeUser(user) {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
  };
}

export async function getUserByUsername(username) {
  return get(
    `SELECT id, username, name, password_hash, password_salt
     FROM users
     WHERE username = ?;`,
    [username],
  );
}

export async function getUserById(id) {
  return get(
    `SELECT id, username, name
     FROM users
     WHERE id = ?;`,
    [id],
  );
}

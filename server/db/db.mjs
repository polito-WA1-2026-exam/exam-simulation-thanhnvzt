import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, '..', 'studyplan.sqlite');

sqlite3.verbose();

const db = new sqlite3.Database(dbPath);

export function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function runCallback(err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

export function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

export function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

export function exec(sql) {
  return new Promise((resolve, reject) => {
    db.exec(sql, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

export async function transaction(work) {
  await exec('BEGIN IMMEDIATE TRANSACTION;');
  try {
    const result = await work();
    await exec('COMMIT;');
    return result;
  } catch (err) {
    await exec('ROLLBACK;').catch(() => {});
    throw err;
  }
}

export async function enableForeignKeys() {
  await exec('PRAGMA foreign_keys = ON;');
}

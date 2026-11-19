// One-time: converts any plain-text passwords in the users table to bcrypt hashes.
// Usage: node --env-file=.env scripts/hash-existing-passwords.mjs
// Safe to re-run: rows that are already bcrypt hashes are left untouched.
import mysql2 from "mysql2/promise";
import bcrypt from "bcryptjs";

const { DB_HOST = "localhost", DB_PORT = "3306", DB_USER, DB_PASSWORD = "", DB_NAME } = process.env;
const conn = await mysql2.createConnection({
  host: DB_HOST, port: Number(DB_PORT), user: DB_USER, password: DB_PASSWORD, database: DB_NAME,
});

const isHash = (v) => /^\$2[aby]\$\d{2}\$.{53}$/.test(v || "");
const [rows] = await conn.query("SELECT id, userId, password FROM users");
let hashed = 0;
for (const r of rows) {
  if (isHash(r.password)) continue;
  await conn.query("UPDATE users SET password = ? WHERE id = ?", [await bcrypt.hash(r.password, 12), r.id]);
  hashed++;
}
console.log(`Users: ${rows.length}, newly hashed: ${hashed}, already hashed: ${rows.length - hashed}`);
await conn.end();

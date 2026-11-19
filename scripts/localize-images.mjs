// One-time: downloads images that are still stored on Cloudinary (or any http URL) into ./uploads
// and points the settings to the local copy.  Usage: node --env-file=.env scripts/localize-images.mjs
import mysql2 from "mysql2/promise";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const { DB_HOST = "localhost", DB_PORT = "3306", DB_USER, DB_PASSWORD = "", DB_NAME } = process.env;
const UPLOAD_DIR = process.env.UPLOAD_DIR ? path.resolve(process.env.UPLOAD_DIR) : path.join(process.cwd(), "uploads");

const c = await mysql2.createConnection({
  host: DB_HOST, port: Number(DB_PORT), user: DB_USER, password: DB_PASSWORD, database: DB_NAME,
});

const EXT = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };
await fs.mkdir(UPLOAD_DIR, { recursive: true });

const [rows] = await c.query("SELECT id, logoUrl, stampUrl, qrCodeUrl FROM settings");
let copied = 0;
for (const row of rows) {
  for (const field of ["logo", "stamp", "qrCode"]) {
    const url = row[`${field}Url`];
    if (!url || !/^https?:\/\//i.test(url)) continue;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const type = (res.headers.get("content-type") || "").split(";")[0].trim();
      const ext = EXT[type];
      if (!ext) throw new Error(`unsupported type ${type}`);
      const name = `${randomUUID()}.${ext}`;
      await fs.writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await res.arrayBuffer()));
      await c.query(`UPDATE settings SET ${field}Url = ?, ${field}PublicId = ? WHERE id = ?`, [
        `/api/uploads/${name}`, name, row.id,
      ]);
      copied++;
      console.log(`settings #${row.id} ${field}: saved locally as ${name}`);
    } catch (e) {
      console.error(`settings #${row.id} ${field}: FAILED (${e.message}) — left unchanged`);
    }
  }
}
console.log(`Done. Images copied: ${copied}`);
await c.end();

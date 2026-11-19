// One-time upgrade of an existing database to the multi-business layout.
// Usage: node --env-file=.env scripts/migrate-multi-business.mjs
// All existing data is assigned to the first business (named after your current company name).
// Safe to re-run.
import mysql2 from "mysql2/promise";

const { DB_HOST = "localhost", DB_PORT = "3306", DB_USER, DB_PASSWORD = "", DB_NAME } = process.env;
const c = await mysql2.createConnection({
  host: DB_HOST, port: Number(DB_PORT), user: DB_USER, password: DB_PASSWORD, database: DB_NAME,
});

await c.query(`CREATE TABLE IF NOT EXISTS businesses (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  createdAt DATETIME NOT NULL,
  updatedAt DATETIME NOT NULL
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);

const [[{ n }]] = await c.query("SELECT COUNT(*) n FROM businesses");
if (n === 0) {
  let name = "MD Consultancy";
  try {
    const [s] = await c.query("SELECT companyName FROM settings ORDER BY id LIMIT 1");
    if (s[0]?.companyName) name = s[0].companyName;
  } catch {}
  await c.query("INSERT INTO businesses (name, createdAt, updatedAt) VALUES (?, NOW(), NOW())", [name]);
  console.log(`Created first business "${name}"`);
}
const [[first]] = await c.query("SELECT id FROM businesses ORDER BY id LIMIT 1");

for (const table of ["customers", "products", "custom_spendings", "settings", "invoices"]) {
  const [cols] = await c.query(`SHOW COLUMNS FROM \`${table}\` LIKE 'businessId'`);
  if (cols.length === 0) {
    await c.query(`ALTER TABLE \`${table}\` ADD COLUMN businessId INT UNSIGNED NOT NULL DEFAULT ${first.id}`);
    await c.query(`ALTER TABLE \`${table}\` ALTER COLUMN businessId DROP DEFAULT`);
    await c.query(`ALTER TABLE \`${table}\` ADD INDEX idx_${table}_business (businessId)`);
    console.log(`${table}: businessId added, existing rows -> business ${first.id}`);
  }
}

// Invoice numbers must be unique per business, not globally
const [idx] = await c.query("SHOW INDEX FROM invoices WHERE Column_name = 'invoiceNumber' AND Non_unique = 0");
for (const name of new Set(idx.map((i) => i.Key_name))) {
  const [multi] = await c.query("SHOW INDEX FROM invoices WHERE Key_name = ?", [name]);
  if (multi.length === 1) {
    await c.query(`ALTER TABLE invoices DROP INDEX \`${name}\``);
    console.log(`Dropped global unique index ${name}`);
  }
}
const [uq] = await c.query("SHOW INDEX FROM invoices WHERE Key_name = 'uq_invoice_business_number'");
if (uq.length === 0) {
  await c.query("ALTER TABLE invoices ADD UNIQUE INDEX uq_invoice_business_number (businessId, invoiceNumber)");
  console.log("Added unique (businessId, invoiceNumber)");
}

console.log("Done.");
await c.end();

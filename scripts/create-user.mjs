// Usage: node --env-file=.env scripts/create-user.mjs <userId> <password>
// Creates the MySQL database (if missing), the users table, and adds/updates a login user.
import mysql2 from "mysql2";
import bcrypt from "bcryptjs";
import { Sequelize, DataTypes } from "sequelize";

const [userId, password] = process.argv.slice(2);
if (!userId || !password) {
  console.error("Usage: node --env-file=.env scripts/create-user.mjs <userId> <password>");
  process.exit(1);
}

const { DB_HOST = "localhost", DB_PORT = "3306", DB_USER, DB_PASSWORD = "", DB_NAME } = process.env;
if (!DB_USER || !DB_NAME) {
  console.error("DB_USER and DB_NAME must be set in .env");
  process.exit(1);
}

// Make sure the database itself exists
const conn = mysql2.createConnection({
  host: DB_HOST,
  port: Number(DB_PORT),
  user: DB_USER,
  password: DB_PASSWORD,
});
await new Promise((resolve, reject) =>
  conn.query(
    `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    (err) => (err ? reject(err) : resolve())
  )
);
conn.end();

const sequelize = new Sequelize(DB_NAME, DB_USER, DB_PASSWORD, {
  host: DB_HOST,
  port: Number(DB_PORT),
  dialect: "mysql",
  dialectModule: mysql2,
  logging: false,
});

const User = sequelize.define(
  "User",
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    password: { type: DataTypes.STRING(255), allowNull: false },
  },
  { tableName: "users" }
);

await User.sync();
const hash = await bcrypt.hash(password, 12);
const [user, created] = await User.findOrCreate({ where: { userId }, defaults: { password: hash } });
if (!created) await user.update({ password: hash });
console.log(`${created ? "Created" : "Updated"} user "${userId}"`);
await sequelize.close();

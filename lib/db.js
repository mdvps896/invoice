import { Sequelize } from "sequelize";
import mysql2 from "mysql2";

// MySQL credentials are read from separate env variables (no single connection string)
const DB_HOST = process.env.DB_HOST || "localhost";
const DB_PORT = parseInt(process.env.DB_PORT || "3306", 10);
const DB_USER = process.env.DB_USER;
const DB_PASSWORD = process.env.DB_PASSWORD ?? "";
const DB_NAME = process.env.DB_NAME;

if (!DB_USER || !DB_NAME) {
  throw new Error(
    "Please define DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_NAME environment variables inside .env"
  );
}

// Keep a single Sequelize instance across hot reloads / serverless invocations
const globalForDb = globalThis;
if (!globalForDb.__mysql) {
  globalForDb.__mysql = {
    sequelize: new Sequelize(DB_NAME, DB_USER, DB_PASSWORD, {
      host: DB_HOST,
      port: DB_PORT,
      dialect: "mysql",
      dialectModule: mysql2,
      logging: false,
      timezone: "+00:00",
      pool: { max: 10, min: 0, acquire: 10000, idle: 10000 },
      define: { charset: "utf8mb4", collate: "utf8mb4_unicode_ci" },
    }),
    ready: null,
  };
}

const state = globalForDb.__mysql;
export const sequelize = state.sequelize;

async function connectToDatabase() {
  if (!state.ready) {
    state.ready = (async () => {
      await sequelize.authenticate();
      // Load every model so all tables exist, then create missing tables
      await import("@/models/index");
      await sequelize.sync();
      const { Business } = await import("@/models/index");
      if ((await Business.count()) === 0) await Business.create({ name: "MD Consultancy" });
      console.log("MySQL connected and tables synced");
      return sequelize;
    })().catch((error) => {
      console.error("Database connection failed:", error);
      state.ready = null;
      throw error;
    });
  }
  return state.ready;
}

export default connectToDatabase;

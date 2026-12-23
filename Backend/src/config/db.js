import mysql from "mysql2/promise";

let pool;

export async function connectDatabase() {
  const missingConfig = ["DB_HOST", "DB_USER", "DB_NAME"].filter(
    (key) => !process.env[key],
  );
  if (missingConfig.length) {
    throw new Error(`Missing database configuration: ${missingConfig.join(", ")}`);
  }

  pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: "utf8mb4",
  });
  await pool.query("SELECT 1");
  console.log("MySQL connected");
  return pool;
}

export function getDatabase() {
  if (!pool) {
    throw new Error("Database connection has not been initialized");
  }
  return pool;
}
import pg from "pg";

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10
});

pool.on("error", (err) => {
  console.error("Unexpected error on idle client", err);
});

export const query = async (text, params) => {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  if (process.env.LOG_SQL === "true") {
    console.log("executed query", { text, duration, rows: res.rowCount });
  }
  return res;
};

export default pool;


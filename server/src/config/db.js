const { Pool } = require("pg");
const path = require("path");

require("dotenv").config({
  path: path.resolve(__dirname, "../../../.env")
});

const pool = new Pool({
  host: "127.0.0.1",
  port: 5433,
  user: "sweety_user",
  password: process.env.DB_PASSWORD,
  database: "sweety_db"
});

module.exports = pool;
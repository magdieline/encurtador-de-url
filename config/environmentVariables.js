require('dotenv').config();


const {
  PORT = '3000',
  HOST = 'localhost',
  NODE_ENV = 'development',
  DB_PATH = './data/encurtador.db',
} = process.env;

const BASE_URL = process.env.BASE_URL || `http://${HOST}:${PORT}`;

module.exports = {
  PORT,
  HOST,
  NODE_ENV,
  DB_PATH,
  BASE_URL,
};

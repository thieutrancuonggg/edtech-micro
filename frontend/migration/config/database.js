require('dotenv').config({ path: '../.env.local' });

module.exports = {
  development: {
    username: process.env.POSTGRES_USER || 'edtech',
    password: process.env.POSTGRES_PASSWORD || 'edtech_secret_2024',
    database: process.env.POSTGRES_DB || 'edtech',
    host: process.env.POSTGRES_HOST || '127.0.0.1',
    port: parseInt(process.env.POSTGRES_PORT || '5432'),
    dialect: 'postgres',
    logging: console.log,
  },
  production: {
    username: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB,
    host: process.env.POSTGRES_HOST || 'postgres',
    port: parseInt(process.env.POSTGRES_PORT || '5432'),
    dialect: 'postgres',
    logging: false,
  },
};

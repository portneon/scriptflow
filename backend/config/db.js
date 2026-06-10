// @ts-nocheck
import { Sequelize } from 'sequelize';
import { logEvent } from '../utils/logger.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });
export const MYSQL_CONFIG = {
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: process.env.MYSQL_PASS,
    database: 'scriptflow'
};
export async function ensureDatabaseExists() {
    const mysql = await import('mysql2/promise');
    const conn = await mysql.createConnection({
        host: MYSQL_CONFIG.host,
        port: MYSQL_CONFIG.port,
        user: MYSQL_CONFIG.user,
        password: MYSQL_CONFIG.password
    });
    await conn.query(`CREATE DATABASE IF NOT EXISTS ${MYSQL_CONFIG.database} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    await conn.end();
}
export const sequelize = new Sequelize(MYSQL_CONFIG.database, MYSQL_CONFIG.user, MYSQL_CONFIG.password, {
    host: MYSQL_CONFIG.host,
    port: MYSQL_CONFIG.port,
    dialect: 'mysql',
    logging: (sql) => {
        logEvent('info', 'DATABASE_QUERY', `SQL: ${sql.substring(0, 150)}${sql.length > 150 ? '...' : ''}`, { sql });
    },
    pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
    }
});

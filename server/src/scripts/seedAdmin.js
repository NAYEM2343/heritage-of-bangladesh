const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const bcrypt = require('bcryptjs');
const pool = require('../config/db');

/**
 * Safely creates a new ADMIN user or promotes an existing user to ADMIN
 * inside a transaction without modifying existing passwords or duplicating roles.
 */
async function seedAdmin(connection, { email, password, fullName }) {
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!normalizedEmail) {
    throw new Error('ADMIN_EMAIL environment variable is required.');
  }

  const [roles] = await connection.query(
    'SELECT id FROM roles WHERE role_code = ? LIMIT 1',
    ['ADMIN']
  );
  if (roles.length === 0) {
    throw new Error('ADMIN role not found in roles table.');
  }
  const adminRoleId = roles[0].id;

  const [existingUsers] = await connection.query(
    'SELECT id, full_name, email, account_status FROM users WHERE email = ? LIMIT 1',
    [normalizedEmail]
  );

  let userId;
  let action;

  if (existingUsers.length > 0) {
    userId = existingUsers[0].id;

    const [existingRoles] = await connection.query(
      'SELECT id FROM user_roles WHERE user_id = ? AND role_id = ? LIMIT 1',
      [userId, adminRoleId]
    );

    if (existingRoles.length > 0) {
      action = 'already_admin';
    } else {
      await connection.query(
        'INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)',
        [userId, adminRoleId]
      );
      action = 'promoted';
    }
  } else {
    if (typeof password !== 'string' || password.length < 8) {
      throw new Error('ADMIN_PASSWORD (at least 8 characters) is required to create a new admin user.');
    }

    const displayName =
      typeof fullName === 'string' && fullName.trim()
        ? fullName.trim()
        : 'Heritage Platform Admin';

    const passwordHash = await bcrypt.hash(password, 12);

    const [insertResult] = await connection.query(
      `INSERT INTO users (full_name, email, password_hash, account_status)
       VALUES (?, ?, ?, 'ACTIVE')`,
      [displayName, normalizedEmail, passwordHash]
    );
    userId = insertResult.insertId;

    await connection.query(
      'INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)',
      [userId, adminRoleId]
    );
    action = 'created';
  }

  return { userId, email: normalizedEmail, action };
}

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_NAME;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await seedAdmin(connection, { email, password, fullName });
    await connection.commit();

    if (result.action === 'created') {
      console.log(`Admin user created (id=${result.userId}, email=${result.email}).`);
    } else if (result.action === 'promoted') {
      console.log(`Existing user promoted to ADMIN (id=${result.userId}, email=${result.email}); existing password preserved.`);
    } else {
      console.log(`User already has ADMIN role (id=${result.userId}, email=${result.email}); no changes made.`);
    }
  } catch (error) {
    await connection.rollback();
    console.error('Admin seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    connection.release();
    await pool.end();
  }
}

if (require.main === module) {
  main();
}

module.exports = { seedAdmin };

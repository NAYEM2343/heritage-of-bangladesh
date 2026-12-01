
const pool = require('../../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

async function registerUser({ full_name, email, phone, password }) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [existingUsers] = await connection.query(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existingUsers.length > 0) {
            const error = new Error('Email is already registered');
            error.statusCode = 409;
            throw error;
        }

        const password_hash = await bcrypt.hash(password, 12);

        const [result] = await connection.query(
            `INSERT INTO users
             (full_name, email, phone, password_hash)
             VALUES (?, ?, ?, ?)`,
            [full_name, email, phone || null, password_hash]
        );

        const [roles] = await connection.query(
            'SELECT id FROM roles WHERE role_code = ?',
            ['REGISTERED_USER']
        );

        if (roles.length === 0) {
            throw new Error('Default user role not found');
        }

        await connection.query(
            'INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)',
            [result.insertId, roles[0].id]
        );

        await connection.commit();

        return {
            id: result.insertId,
            full_name,
            email,
            role: 'REGISTERED_USER'
        };
    } catch (error) {
        await connection.rollback();
        if (error.code === 'ER_DUP_ENTRY') {
            const dupErr = new Error('Email or phone is already registered');
            dupErr.statusCode = 409;
            throw dupErr;
        }
        throw error;
    } finally {
        connection.release();
    }
}

async function loginUser({ email, password }) {
    const [users] = await pool.query(
        `SELECT id, full_name, email, password_hash, account_status
         FROM users WHERE email = ?`,
        [email]
    );

    if (users.length === 0) {
        const error = new Error('Invalid email or password');
        error.statusCode = 401;
        throw error;
    }

    const user = users[0];

    const passwordMatches = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!passwordMatches) {
        const error = new Error('Invalid email or password');
        error.statusCode = 401;
        throw error;
    }

    if (user.account_status !== 'ACTIVE') {
        const error = new Error('Your account is not active');
        error.statusCode = 403;
        throw error;
    }

    const [roles] = await pool.query(
        `SELECT r.role_code
         FROM roles r
         JOIN user_roles ur ON ur.role_id = r.id
         WHERE ur.user_id = ?`,
        [user.id]
    );

    const roleNames = roles.map(role => role.role_code);

    const token = jwt.sign(
        {
            id: user.id,
            email: user.email,
            roles: roleNames
        },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
    );

    return {
        user: {
            id: user.id,
            full_name: user.full_name,
            email: user.email,
            roles: roleNames
        },
        token
    };
}

module.exports = {
    registerUser,
    loginUser
};

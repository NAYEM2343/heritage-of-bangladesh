
const crypto = require('crypto');
const pool = require('../../config/db');
const bcrypt = require('bcryptjs');
const { signAuthToken } = require('../../utils/jwt');

let dummyHashPromise = null;

function getDummyPasswordHash() {
    if (!dummyHashPromise) {
        dummyHashPromise = bcrypt.hash(crypto.randomBytes(16).toString('hex'), 12);
    }
    return dummyHashPromise;
}

async function registerUser({ full_name, email, phone, password }) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [existingUsers] = await connection.query(
            'SELECT email, phone FROM users WHERE email = ? OR (phone IS NOT NULL AND phone = ?) LIMIT 1',
            [email, phone || null]
        );

        if (existingUsers.length > 0) {
            const conflictMessage =
                existingUsers[0].email === email
                    ? 'Email is already registered'
                    : 'Phone number is already registered';
            const error = new Error(conflictMessage);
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
            role: 'REGISTERED_USER',
            roles: ['REGISTERED_USER']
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
        const dummyHash = await getDummyPasswordHash();
        await bcrypt.compare(password, dummyHash);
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

    const token = signAuthToken({
        id: user.id,
        email: user.email,
        roles: roleNames
    });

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

async function getAuthenticatedUser(userId) {
    const [users] = await pool.query(
        `SELECT
            u.id,
            u.full_name,
            u.email,
            u.phone,
            u.account_status,
            u.created_at,
            up.bio,
            up.avatar_url,
            up.home_district_id,
            d.name AS home_district_name,
            dv.name AS home_division_name
         FROM users u
         LEFT JOIN user_profiles up ON up.user_id = u.id
         LEFT JOIN districts d ON d.id = up.home_district_id
         LEFT JOIN divisions dv ON dv.id = d.division_id
         WHERE u.id = ?
         LIMIT 1`,
        [userId]
    );

    if (users.length === 0) {
        return null;
    }

    const user = users[0];
    if (user.account_status !== 'ACTIVE') {
        const error = new Error('Your account is not active');
        error.statusCode = 403;
        throw error;
    }

    const [roles] = await pool.query(
        `SELECT r.role_code
         FROM roles r
         INNER JOIN user_roles ur ON ur.role_id = r.id
         WHERE ur.user_id = ?
         ORDER BY r.id ASC`,
        [userId]
    );

    const [visitedRows] = await pool.query(
        'SELECT COUNT(*) AS visited_count FROM visited_districts WHERE user_id = ?',
        [userId]
    );

    return {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        account_status: user.account_status,
        created_at: user.created_at,
        bio: user.bio,
        avatar_url: user.avatar_url,
        home_district_id: user.home_district_id,
        home_district_name: user.home_district_name,
        home_division_name: user.home_division_name,
        visited_districts_count: Number(visitedRows[0]?.visited_count || 0),
        roles: roles.map((role) => role.role_code),
    };
}

async function getUserAuthState(userId) {
    const [rows] = await pool.query(
        `SELECT u.account_status, r.role_code
         FROM users u
         LEFT JOIN user_roles ur ON ur.user_id = u.id
         LEFT JOIN roles r ON r.id = ur.role_id
         WHERE u.id = ?
         ORDER BY r.id ASC`,
        [userId]
    );

    if (rows.length === 0) {
        return null;
    }

    return {
        account_status: rows[0].account_status,
        roles: rows.map((row) => row.role_code).filter(Boolean),
    };
}

module.exports = {
    registerUser,
    loginUser,
    getAuthenticatedUser,
    getUserAuthState
};

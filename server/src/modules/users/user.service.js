const pool = require('../../config/db');

async function getUserProfile(userId) {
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
            up.date_of_birth,
            d.name AS home_district_name,
            d.slug AS home_district_slug,
            dv.id AS home_division_id,
            dv.name AS home_division_name
         FROM users u
         LEFT JOIN user_profiles up ON up.user_id = u.id
         LEFT JOIN districts d ON d.id = up.home_district_id
         LEFT JOIN divisions dv ON dv.id = d.division_id
         WHERE u.id = ?`,
        [userId]
    );

    if (users.length === 0) {
        return null;
    }

    const user = users[0];

    const [roles] = await pool.query(
        `SELECT r.role_code
         FROM roles r
         INNER JOIN user_roles ur ON ur.role_id = r.id
         WHERE ur.user_id = ?
         ORDER BY r.id ASC`,
        [userId]
    );

    const [visitedCountRows] = await pool.query(
        'SELECT COUNT(*) AS visited_count FROM visited_districts WHERE user_id = ?',
        [userId]
    );

    user.roles = roles.map((r) => r.role_code);
    user.visited_districts_count = visitedCountRows[0].visited_count;
    return user;
}

async function updateUserProfile(userId, { full_name, phone, bio, home_district_id, date_of_birth }) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const userFields = [];
        const userValues = [];

        if (full_name !== undefined) {
            userFields.push('full_name = ?');
            userValues.push(full_name);
        }

        if (phone !== undefined) {
            userFields.push('phone = ?');
            userValues.push(phone);
        }

        if (userFields.length > 0) {
            userValues.push(userId);
            await connection.query(
                `UPDATE users SET ${userFields.join(', ')}, updated_at = NOW() WHERE id = ?`,
                userValues
            );
        }

        if (home_district_id !== undefined && home_district_id !== null) {
            const [districtRows] = await connection.query(
                'SELECT id FROM districts WHERE id = ? LIMIT 1',
                [home_district_id]
            );
            if (districtRows.length === 0) {
                const err = new Error('Invalid home_district_id: district does not exist');
                err.statusCode = 400;
                throw err;
            }
        }

        const profileCols = [];
        const profileVals = [];
        const profileUpdates = [];

        if (bio !== undefined) {
            profileCols.push('bio');
            profileVals.push(bio);
            profileUpdates.push('bio = VALUES(bio)');
        }
        if (home_district_id !== undefined) {
            profileCols.push('home_district_id');
            profileVals.push(home_district_id);
            profileUpdates.push('home_district_id = VALUES(home_district_id)');
        }
        if (date_of_birth !== undefined) {
            profileCols.push('date_of_birth');
            profileVals.push(date_of_birth);
            profileUpdates.push('date_of_birth = VALUES(date_of_birth)');
        }

        if (profileCols.length > 0) {
            const placeholders = profileCols.map(() => '?').join(', ');
            await connection.query(
                `INSERT INTO user_profiles (user_id, ${profileCols.join(', ')})
                 VALUES (?, ${placeholders})
                 ON DUPLICATE KEY UPDATE ${profileUpdates.join(', ')}, updated_at = NOW()`,
                [userId, ...profileVals]
            );
        }

        await connection.commit();
        return getUserProfile(userId);
    } catch (error) {
        await connection.rollback();
        if (error.code === 'ER_DUP_ENTRY') {
            const dupErr = new Error('Phone number is already in use');
            dupErr.statusCode = 409;
            throw dupErr;
        }
        throw error;
    } finally {
        connection.release();
    }
}

async function updateUserAvatar(userId, avatarUrl) {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const [existing] = await connection.query(
            'SELECT avatar_url FROM user_profiles WHERE user_id = ? LIMIT 1 FOR UPDATE',
            [userId]
        );
        const previousAvatarUrl = existing.length > 0 ? existing[0].avatar_url : null;

        await connection.query(
            `INSERT INTO user_profiles (user_id, avatar_url)
             VALUES (?, ?)
             ON DUPLICATE KEY UPDATE avatar_url = VALUES(avatar_url)`,
            [userId, avatarUrl]
        );

        await connection.commit();
        return { avatarUrl, previousAvatarUrl };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

module.exports = {
    getUserProfile,
    updateUserProfile,
    updateUserAvatar
};

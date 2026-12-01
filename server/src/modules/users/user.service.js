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
            up.date_of_birth
         FROM users u
         LEFT JOIN user_profiles up ON up.user_id = u.id
         WHERE u.id = ?`,
        [userId]
    );

    return users.length > 0 ? users[0] : null;
}

async function updateUserProfile(userId, { full_name, phone }) {
    const fields = [];
    const values = [];

    if (full_name !== undefined) {
        fields.push('full_name = ?');
        values.push(full_name);
    }

    if (phone !== undefined) {
        fields.push('phone = ?');
        values.push(phone);
    }

    if (fields.length === 0) {
        return getUserProfile(userId);
    }

    values.push(userId);

    await pool.query(
        `UPDATE users SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`,
        values
    );

    return getUserProfile(userId);
}

async function updateUserAvatar(userId, avatarUrl) {
    await pool.query(
        `INSERT INTO user_profiles (user_id, avatar_url)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE avatar_url = VALUES(avatar_url)`,
        [userId, avatarUrl]
    );

    return avatarUrl;
}
module.exports = {
    getUserProfile,
    updateUserProfile,
    updateUserAvatar
};
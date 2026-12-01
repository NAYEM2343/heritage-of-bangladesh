const pool = require('../../config/db');

/**
 * List all districts visited by a user along with district & division details
 * and overall Bangladesh journey progress.
 */
async function listVisitedDistricts(userId) {
    const [rows] = await pool.query(
        `SELECT vd.id, vd.district_id, vd.visited_date, vd.note, vd.created_at,
                d.name AS district_name, d.slug AS district_slug,
                d.latitude, d.longitude,
                dv.id AS division_id, dv.name AS division_name, dv.slug AS division_slug
         FROM visited_districts vd
         INNER JOIN districts d ON d.id = vd.district_id
         INNER JOIN divisions dv ON dv.id = d.division_id
         WHERE vd.user_id = ?
         ORDER BY COALESCE(vd.visited_date, DATE(vd.created_at)) DESC, vd.created_at DESC, vd.id DESC`,
        [userId]
    );

    const [totalRows] = await pool.query('SELECT COUNT(*) AS total_districts FROM districts');
    const totalDistricts = totalRows[0].total_districts;
    const visitedCount = rows.length;
    const completionPercentage =
        totalDistricts > 0
            ? Number(((visitedCount / totalDistricts) * 100).toFixed(1))
            : 0;

    return {
        visited: rows,
        summary: {
            visited_count: visitedCount,
            total_districts: totalDistricts,
            completion_percentage: completionPercentage
        }
    };
}

/**
 * Mark a district as visited for the authenticated user.
 * Rejects nonexistent districts (404) and duplicate entries (409).
 */
async function addVisitedDistrict(userId, { district_id, visited_date, note }) {
    const [districtRows] = await pool.query(
        'SELECT id FROM districts WHERE id = ? LIMIT 1',
        [district_id]
    );
    if (districtRows.length === 0) {
        const err = new Error('District not found');
        err.statusCode = 404;
        throw err;
    }

    const [existing] = await pool.query(
        'SELECT id FROM visited_districts WHERE user_id = ? AND district_id = ? LIMIT 1',
        [userId, district_id]
    );
    if (existing.length > 0) {
        const err = new Error('District is already marked as visited');
        err.statusCode = 409;
        throw err;
    }

    let insertId;
    try {
        const [result] = await pool.query(
            `INSERT INTO visited_districts (user_id, district_id, visited_date, note)
             VALUES (?, ?, ?, ?)`,
            [userId, district_id, visited_date || null, note || null]
        );
        insertId = result.insertId;
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            const dupErr = new Error('District is already marked as visited');
            dupErr.statusCode = 409;
            throw dupErr;
        }
        throw error;
    }

    const [rows] = await pool.query(
        `SELECT vd.id, vd.district_id, vd.visited_date, vd.note, vd.created_at,
                d.name AS district_name, d.slug AS district_slug,
                d.latitude, d.longitude,
                dv.id AS division_id, dv.name AS division_name, dv.slug AS division_slug
         FROM visited_districts vd
         INNER JOIN districts d ON d.id = vd.district_id
         INNER JOIN divisions dv ON dv.id = d.division_id
         WHERE vd.id = ? AND vd.user_id = ?
         LIMIT 1`,
        [insertId, userId]
    );

    return rows[0];
}

/**
 * Remove a district from the authenticated user's visited list.
 * Scoped strictly to user_id so users can only delete their own records.
 */
async function removeVisitedDistrict(userId, districtId) {
    const [result] = await pool.query(
        'DELETE FROM visited_districts WHERE user_id = ? AND district_id = ?',
        [userId, districtId]
    );
    return result.affectedRows > 0;
}

module.exports = {
    listVisitedDistricts,
    addVisitedDistrict,
    removeVisitedDistrict
};

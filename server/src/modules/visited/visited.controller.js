const visitedService = require('./visited.service');

function parsePositiveInt(val) {
    if (typeof val !== 'string' && typeof val !== 'number') return null;
    const str = String(val).trim();
    if (!/^[1-9]\d*$/.test(str)) return null;
    const num = Number(str);
    return Number.isSafeInteger(num) ? num : null;
}

function isValidDateString(val) {
    if (typeof val !== 'string') return false;
    const trimmed = val.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
    const [y, m, d] = trimmed.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return (
        dt.getUTCFullYear() === y &&
        dt.getUTCMonth() === m - 1 &&
        dt.getUTCDate() === d
    );
}

/**
 * GET /api/visited
 */
async function list(req, res) {
    try {
        const { visited, summary } = await visitedService.listVisitedDistricts(req.user.id);
        return res.status(200).json({
            success: true,
            data: visited,
            summary
        });
    } catch (error) {
        console.error('List visited districts error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve visited districts'
        });
    }
}

/**
 * POST /api/visited
 * Body: { district_id, visited_date?, note? }
 */
async function add(req, res) {
    try {
        if (Array.isArray(req.body)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid request body; expected a JSON object'
            });
        }
        const body = req.body && typeof req.body === 'object' ? req.body : {};
        const { district_id, visited_date, note } = body;

        const parsedDistrictId = parsePositiveInt(district_id);
        if (!parsedDistrictId) {
            return res.status(400).json({
                success: false,
                message: 'Valid positive integer district_id is required'
            });
        }

        let cleanVisitedDate = null;
        if (visited_date !== undefined && visited_date !== null && visited_date !== '') {
            if (!isValidDateString(visited_date)) {
                return res.status(400).json({
                    success: false,
                    message: 'visited_date must be a valid YYYY-MM-DD date'
                });
            }
            cleanVisitedDate = visited_date.trim();
        }

        let cleanNote = null;
        if (note !== undefined && note !== null) {
            if (typeof note !== 'string') {
                return res.status(400).json({
                    success: false,
                    message: 'note must be a string'
                });
            }
            const trimmedNote = note.trim();
            if (trimmedNote.length > 255) {
                return res.status(400).json({
                    success: false,
                    message: 'note must not exceed 255 characters'
                });
            }
            cleanNote = trimmedNote === '' ? null : trimmedNote;
        }

        const record = await visitedService.addVisitedDistrict(req.user.id, {
            district_id: parsedDistrictId,
            visited_date: cleanVisitedDate,
            note: cleanNote
        });

        return res.status(201).json({
            success: true,
            message: 'District marked as visited',
            data: record
        });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            });
        }
        console.error('Add visited district error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to mark district as visited'
        });
    }
}

/**
 * DELETE /api/visited/:districtId
 */
async function remove(req, res) {
    try {
        const districtId = parsePositiveInt(req.params.districtId);
        if (!districtId) {
            return res.status(400).json({
                success: false,
                message: 'Invalid districtId parameter'
            });
        }

        const deleted = await visitedService.removeVisitedDistrict(req.user.id, districtId);
        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: 'Visited district entry not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'District removed from visited list',
            district_id: districtId
        });
    } catch (error) {
        console.error('Remove visited district error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to remove visited district'
        });
    }
}

module.exports = {
    list,
    add,
    remove
};

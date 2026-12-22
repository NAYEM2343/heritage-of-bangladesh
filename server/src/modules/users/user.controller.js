const fs = require('fs');
const path = require('path');
const userService = require('./user.service');
const { UPLOADS_DIR } = require('../../middleware/upload.middleware');

function resolveSafeAvatarPath(avatarUrl) {
    if (typeof avatarUrl !== 'string') return null;
    const match = avatarUrl.match(/^\/uploads\/([A-Za-z0-9._-]+)$/);
    if (!match) return null;
    const filename = match[1];
    if (filename.includes('..') || filename === '.' || filename === '..') {
        return null;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
        return null;
    }
    return resolved;
}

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

async function getProfile(req, res) {
    try {
        const user = await userService.getUserProfile(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User profile not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Profile retrieved successfully',
            user
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to retrieve profile'
        });
    }
}

async function updateProfile(req, res) {
    try {
        const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
        const { full_name, phone, bio, home_district_id, date_of_birth } = body;

        if (
            full_name === undefined &&
            phone === undefined &&
            bio === undefined &&
            home_district_id === undefined &&
            date_of_birth === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: 'Provide at least one field to update'
            });
        }

        let cleanFullName;
        if (full_name !== undefined) {
            if (typeof full_name !== 'string' || !full_name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: 'Full name cannot be empty'
                });
            }
            cleanFullName = full_name.trim();
            if (cleanFullName.length > 120) {
                return res.status(400).json({
                    success: false,
                    message: 'Full name must not exceed 120 characters'
                });
            }
        }

        let cleanPhone;
        if (phone !== undefined) {
            if (phone === null) {
                cleanPhone = null;
            } else if (typeof phone !== 'string') {
                return res.status(400).json({
                    success: false,
                    message: 'Phone must be a string'
                });
            } else {
                const trimmedPhone = phone.trim();
                if (trimmedPhone.length > 25) {
                    return res.status(400).json({
                        success: false,
                        message: 'Phone must not exceed 25 characters'
                    });
                }
                cleanPhone = trimmedPhone === '' ? null : trimmedPhone;
            }
        }

        let cleanBio;
        if (bio !== undefined) {
            if (bio === null) {
                cleanBio = null;
            } else if (typeof bio !== 'string') {
                return res.status(400).json({
                    success: false,
                    message: 'Bio must be a string'
                });
            } else {
                const trimmedBio = bio.trim();
                if (trimmedBio.length > 2000) {
                    return res.status(400).json({
                        success: false,
                        message: 'Bio must not exceed 2000 characters'
                    });
                }
                cleanBio = trimmedBio === '' ? null : trimmedBio;
            }
        }

        let cleanHomeDistrictId;
        if (home_district_id !== undefined) {
            if (home_district_id === null || home_district_id === '') {
                cleanHomeDistrictId = null;
            } else {
                cleanHomeDistrictId = parsePositiveInt(home_district_id);
                if (cleanHomeDistrictId === null) {
                    return res.status(400).json({
                        success: false,
                        message: 'home_district_id must be a positive integer'
                    });
                }
            }
        }

        let cleanDob;
        if (date_of_birth !== undefined) {
            if (date_of_birth === null || date_of_birth === '') {
                cleanDob = null;
            } else if (!isValidDateString(date_of_birth)) {
                return res.status(400).json({
                    success: false,
                    message: 'date_of_birth must be a valid YYYY-MM-DD date'
                });
            } else {
                const trimmedDob = date_of_birth.trim();
                const today = new Date().toISOString().slice(0, 10);
                if (trimmedDob > today) {
                    return res.status(400).json({
                        success: false,
                        message: 'date_of_birth cannot be in the future'
                    });
                }
                cleanDob = trimmedDob;
            }
        }

        const user = await userService.updateUserProfile(req.user.id, {
            full_name: cleanFullName,
            phone: cleanPhone,
            bio: cleanBio,
            home_district_id: cleanHomeDistrictId,
            date_of_birth: cleanDob
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User profile not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            user
        });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            });
        }
        console.error('Profile update error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to update profile'
        });
    }
}

async function uploadAvatar(req, res) {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Please select an image to upload'
            });
        }

        const avatarUrl = `/uploads/${req.file.filename}`;

        const result = await userService.updateUserAvatar(req.user.id, avatarUrl);
        const previousAvatarUrl =
            result && typeof result === 'object' ? result.previousAvatarUrl : null;
        if (previousAvatarUrl && previousAvatarUrl !== avatarUrl) {
            const oldPath = resolveSafeAvatarPath(previousAvatarUrl);
            if (oldPath && fs.existsSync(oldPath)) {
                fs.unlink(oldPath, () => {});
            }
        }

        return res.status(200).json({
            success: true,
            message: 'Profile picture uploaded successfully',
            avatar_url: avatarUrl
        });
    } catch (error) {
        if (req.file && req.file.path && fs.existsSync(req.file.path)) {
            fs.unlink(req.file.path, () => {});
        }
        if (error.statusCode) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            });
        }
        console.error('Avatar upload error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to upload profile picture'
        });
    }
}

module.exports = {
    getProfile,
    updateProfile,
    uploadAvatar
};

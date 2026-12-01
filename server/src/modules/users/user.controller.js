const userService = require('./user.service');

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
        const { full_name, phone } = req.body;

        if (full_name === undefined && phone === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Provide at least one field to update'
            });
        }

        if (full_name !== undefined &&
            (typeof full_name !== 'string' || !full_name.trim())) {
            return res.status(400).json({
                success: false,
                message: 'Full name cannot be empty'
            });
        }

        if (phone !== undefined &&
            phone !== null &&
            typeof phone !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Phone must be a string'
            });
        }

        const user = await userService.updateUserProfile(req.user.id, {
            full_name: full_name === undefined ? undefined : full_name.trim(),
            phone
        });

        return res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            user
        });
    } catch (error) {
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

        await userService.updateUserAvatar(req.user.id, avatarUrl);

        return res.status(200).json({
            success: true,
            message: 'Profile picture uploaded successfully',
            avatar_url: avatarUrl
        });
    } catch (error) {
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
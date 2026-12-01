
const authService = require('./auth.service');

async function register(req, res) {
    try {
        const { full_name, email, phone, password } = req.body;

        if (!full_name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Full name, email and password are required'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 8 characters'
            });
        }

        const user = await authService.registerUser({
            full_name: full_name.trim(),
            email: email.trim().toLowerCase(),
            phone,
            password
        });

        return res.status(201).json({
            success: true,
            message: 'Registration successful',
            user
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Registration failed'
        });
    }
}

async function login(req, res) {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required'
            });
        }

        const result = await authService.loginUser({
            email: email.trim().toLowerCase(),
            password
        });

        return res.status(200).json({
            success: true,
            message: 'Login successful',
            ...result
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Login failed'
        });
    }
}

module.exports = {
    register,
    login
};

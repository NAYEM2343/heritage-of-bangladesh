
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API home
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'Heritage of Bangladesh API is running'
    });
});

// Database health check
app.get('/api/health/db', async (req, res) => {
    try {
        const pool = require('./config/db');
        await pool.query('SELECT 1');

        res.json({
            success: true,
            message: 'Database connection is healthy'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Database connection failed'
        });
    }
});

// Authentication routes
const authRoutes = require('./modules/auth/auth.routes');
app.use('/api/auth', authRoutes);

// User routes
const userRoutes = require('./modules/users/user.routes');
app.use('/api/users', userRoutes);

// Heritage router registration
const heritageRoutes = require('./modules/heritage/heritage.routes');
app.use('/api/heritage', heritageRoutes);

module.exports = app;


const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { getAllowedCorsOrigins, getTrustProxySetting } = require('./config/env');
const { protectCookieMutations } = require('./middleware/csrf.middleware');
const { UPLOADS_DIR, ensureUploadsDir } = require('./middleware/upload.middleware');
const notFoundHandler = require('./middleware/notFound.middleware');
const errorHandler = require('./middleware/error.middleware');

const app = express();

app.disable('x-powered-by');
const trustProxySetting = getTrustProxySetting();
if (trustProxySetting !== false) {
    app.set('trust proxy', trustProxySetting);
}

// Security headers
app.use(
    helmet({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
);

// Configurable origin allowlist (no wildcard default)
const corsOptions = {
    origin(origin, callback) {
        if (!origin) {
            return callback(null, true);
        }
        const allowedOrigins = getAllowedCorsOrigins();
        return callback(null, allowedOrigins.includes(origin));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api', protectCookieMutations);

// Serve uploaded images from the shared uploads directory
ensureUploadsDir();
app.use('/uploads', express.static(UPLOADS_DIR));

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

// Divisions & Districts router registration
const { divisionRouter, districtRouter } = require('./modules/districts/district.routes');
app.use('/api/divisions', divisionRouter);
app.use('/api/districts', districtRouter);

// Visited districts router registration
const visitedRoutes = require('./modules/visited/visited.routes');
app.use('/api/visited', visitedRoutes);

// Tourism routes (public destinations & guides)
const destinationRoutes = require('./modules/tourism/destination.routes');
const guideRoutes = require('./modules/tourism/guide.routes');
app.use('/api/destinations', destinationRoutes);
app.use('/api/guides', guideRoutes);

// Marketplace routes (public products, seller applications, cart & orders)
const productRoutes = require('./modules/marketplace/product.routes');
const sellerRoutes = require('./modules/marketplace/seller.routes');
const cartRoutes = require('./modules/marketplace/cart.routes');
const orderRoutes = require('./modules/marketplace/order.routes');
app.use('/api/products', productRoutes);
app.use('/api/sellers', sellerRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);

// Community routes (posts, comments, likes, public author profiles, content reports)
const authenticateToken = require('./middleware/auth.middleware');
const communityPostController = require('./modules/community/post.controller');
const communityPostRoutes = require('./modules/community/post.routes');
app.get('/api/community/authors/:id', communityPostController.getPublicAuthor);
app.post('/api/community/reports', authenticateToken, communityPostController.reportContent);
app.use('/api/community/posts', communityPostRoutes);

// Admin routes (overview, heritage management, community moderation)
const adminRoutes = require('./modules/admin/admin.routes');
app.use('/api/admin', adminRoutes);

// 404 & global error handling middleware (must be mounted after all routes)
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;

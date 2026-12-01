const multer = require('multer');

function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    // Invalid JSON body from express.json()
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({
            success: false,
            message: 'Invalid JSON payload'
        });
    }

    // Multer file upload errors
    if (err instanceof multer.MulterError || err.name === 'MulterError') {
        const message =
            err.code === 'LIMIT_FILE_SIZE'
                ? 'Uploaded file exceeds the 5 MB size limit'
                : err.message;
        return res.status(400).json({
            success: false,
            message
        });
    }

    // Multer fileFilter rejection from upload.middleware.js
    if (err.message === 'Only JPG, PNG and WEBP images are allowed.') {
        return res.status(400).json({
            success: false,
            message: err.message
        });
    }

    const statusCode = err.statusCode || err.status || 500;
    if (statusCode >= 400 && statusCode < 500) {
        return res.status(statusCode).json({
            success: false,
            message: err.message || 'Bad request'
        });
    }

    console.error('Unhandled server error:', err);
    return res.status(500).json({
        success: false,
        message: 'Internal server error'
    });
}

module.exports = errorHandler;

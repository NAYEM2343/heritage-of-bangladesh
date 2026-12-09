const fs = require('fs');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');

const UPLOADS_DIR = path.resolve(__dirname, '../uploads');

function ensureUploadsDir(targetDir = UPLOADS_DIR) {
    fs.mkdirSync(targetDir, { recursive: true });
    return targetDir;
}

ensureUploadsDir();

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        try {
            cb(null, ensureUploadsDir());
        } catch (error) {
            cb(error);
        }
    },

    filename: (req, file, cb) => {
        const extension = {
            'image/jpeg': '.jpg',
            'image/png': '.png',
            'image/webp': '.webp'
        }[file.mimetype];

        const filename = crypto.randomBytes(16).toString('hex') + extension;
        cb(null, filename);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp'
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Only JPG, PNG and WEBP images are allowed.'));
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

upload.UPLOADS_DIR = UPLOADS_DIR;
upload.ensureUploadsDir = ensureUploadsDir;

module.exports = upload;
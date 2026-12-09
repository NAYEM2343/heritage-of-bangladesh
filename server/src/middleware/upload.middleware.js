const fs = require('fs');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');

const UPLOADS_DIR = path.resolve(__dirname, '../uploads');
const PRODUCT_UPLOADS_DIR = path.join(UPLOADS_DIR, 'products');

function ensureUploadsDir(targetDir = UPLOADS_DIR) {
    fs.mkdirSync(targetDir, { recursive: true });
    return targetDir;
}

ensureUploadsDir(UPLOADS_DIR);
ensureUploadsDir(PRODUCT_UPLOADS_DIR);

const MIME_TO_EXTENSION = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp'
};

function createImageDiskStorage(getTargetDir) {
    return multer.diskStorage({
        destination: (req, file, cb) => {
            try {
                cb(null, ensureUploadsDir(getTargetDir()));
            } catch (error) {
                cb(error);
            }
        },

        filename: (req, file, cb) => {
            const extension = MIME_TO_EXTENSION[file.mimetype];
            const filename = crypto.randomBytes(16).toString('hex') + extension;
            cb(null, filename);
        }
    });
}

const storage = createImageDiskStorage(() => UPLOADS_DIR);
const productStorage = createImageDiskStorage(() => PRODUCT_UPLOADS_DIR);

const fileFilter = (req, file, cb) => {
    if (Object.prototype.hasOwnProperty.call(MIME_TO_EXTENSION, file.mimetype)) {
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

const productUpload = multer({
    storage: productStorage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

upload.UPLOADS_DIR = UPLOADS_DIR;
upload.PRODUCT_UPLOADS_DIR = PRODUCT_UPLOADS_DIR;
upload.ensureUploadsDir = ensureUploadsDir;
upload.productUpload = productUpload;

module.exports = upload;
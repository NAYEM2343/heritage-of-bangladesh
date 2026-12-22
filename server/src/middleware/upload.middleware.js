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
    'image/webp': '.webp',
    'image/gif': '.gif'
};

function detectImageMimeFromMagicBytes(buf) {
    if (!buf || buf.length < 12) return null;
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
        return 'image/jpeg';
    }
    if (
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
    ) {
        return 'image/png';
    }
    if (
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
        return 'image/webp';
    }
    const header6 = buf.subarray(0, 6).toString('ascii');
    if (header6 === 'GIF87a' || header6 === 'GIF89a') {
        return 'image/gif';
    }
    return null;
}

function unlinkUploadedFiles(files) {
    for (const file of files) {
        if (!file || !file.path) continue;
        const resolved = path.resolve(file.path);
        if (!resolved.startsWith(UPLOADS_DIR + path.sep)) continue;
        try {
            if (fs.existsSync(resolved)) {
                fs.unlinkSync(resolved);
            }
        } catch {
            // Best-effort cleanup for rejected uploads
        }
    }
}

function createUploadValidationError(message, code = 'INVALID_IMAGE_FILE') {
    const err = new Error(message);
    err.statusCode = 400;
    err.code = code;
    return err;
}

function verifyUploadedImages(req, res, next) {
    const files = [];
    if (req.file) files.push(req.file);
    if (Array.isArray(req.files)) files.push(...req.files);
    if (!files.length) return next();

    for (const file of files) {
        let fd = null;
        try {
            fd = fs.openSync(file.path, 'r');
            const header = Buffer.alloc(16);
            const bytesRead = fs.readSync(fd, header, 0, header.length, 0);
            const detectedMime = detectImageMimeFromMagicBytes(header.subarray(0, bytesRead));
            if (!detectedMime || detectedMime !== file.mimetype) {
                unlinkUploadedFiles(files);
                return next(
                    createUploadValidationError(
                        'Uploaded file content does not match a valid JPG, PNG, WEBP, or GIF image.'
                    )
                );
            }
        } catch {
            unlinkUploadedFiles(files);
            return next(createUploadValidationError('Unable to validate uploaded image file.'));
        } finally {
            if (fd !== null) {
                try {
                    fs.closeSync(fd);
                } catch {
                    // ignore close errors
                }
            }
        }
    }

    return next();
}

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
        cb(
            createUploadValidationError(
                'Only JPG, PNG, WEBP, and GIF images are allowed.',
                'INVALID_IMAGE_TYPE'
            )
        );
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
upload.verifyUploadedImages = verifyUploadedImages;
upload.detectImageMimeFromMagicBytes = detectImageMimeFromMagicBytes;

module.exports = upload;
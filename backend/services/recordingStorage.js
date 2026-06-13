const fs = require('fs');
const path = require('path');
const multer = require('multer');

const uploadDir = path.join(__dirname, '..', 'uploads', 'recordings');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.mp4';
    const safeId = String(req.params.id).replace(/[^a-zA-Z0-9-]/g, '');
    cb(null, `${safeId}-${Date.now()}${ext}`);
  },
});

const uploadRecordingMiddleware = multer({
  storage,
  limits: { fileSize: 150 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'video/mp4',
      'video/webm',
      'video/quicktime',
      'video/x-msvideo',
      'video/mpeg',
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Please upload a video file (MP4, WebM, or MOV).'));
    }
  },
}).single('recording');

function publicRecordingUrl(filename) {
  const base = process.env.API_PUBLIC_URL || `http://localhost:${process.env.PORT || 3002}`;
  return `${base}/uploads/recordings/${filename}`;
}

module.exports = {
  uploadRecordingMiddleware,
  publicRecordingUrl,
};

const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure upload directories exist
const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = process.env.UPLOAD_PATH || './uploads';
    let folder = 'misc';
    if (file.fieldname === 'resume') folder = 'resumes';
    else if (file.fieldname === 'photo') folder = 'photos';
    else if (file.fieldname === 'logo') folder = 'logos';

    const dir = path.join(uploadPath, folder);
    ensureDir(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${req.user?.id || 'file'}-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedResume = ['.pdf', '.doc', '.docx'];
  const allowedImage = ['.jpg', '.jpeg', '.png', '.webp'];
  const ext = path.extname(file.originalname).toLowerCase();

  if (file.fieldname === 'resume') {
    if (allowedResume.includes(ext)) cb(null, true);
    else cb(new Error('Resume must be PDF or Word document'), false);
  } else if (['photo', 'logo'].includes(file.fieldname)) {
    if (allowedImage.includes(ext)) cb(null, true);
    else cb(new Error('Image must be JPG, PNG, or WEBP'), false);
  } else {
    cb(null, true);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 },
});

module.exports = upload;

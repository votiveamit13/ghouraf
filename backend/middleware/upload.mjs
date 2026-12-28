import multer from "multer";
import path from "path";
import sharp from "sharp";

const storage = multer.memoryStorage();
const MAX_IMAGE_MB = 10; // Keep in step with frontend/src/utils/postForm.js
const multerUpload = multer({
  storage,
  // Multer stops at the limit itself, so add 1 byte to allow exactly 10 MB.
  limits: { fileSize: MAX_IMAGE_MB * 1024 * 1024 + 1 },
});

const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".jfif", ".png", ".gif", ".webp"];
const IMAGE_FORMATS = ["jpeg", "png", "gif", "webp"];

const getImageError = async (file) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!IMAGE_EXTENSIONS.includes(ext)) {
    return `"${file.originalname}" is not supported. Please upload JPG, JPEG, JFIF, PNG, GIF or WEBP images.`;
  }

  try {
    // Reads the real content, so a renamed or damaged file is caught here.
    const { format } = await sharp(file.buffer).metadata();
    if (IMAGE_FORMATS.includes(format)) return null;
  } catch {
    // Not readable as an image: handled below.
  }
  return `"${file.originalname}" is damaged or is not a real image. Please choose another image.`;
};

// Rejects unreadable images before any controller saves data.
const verifyImages = async (req, res, next) => {
  const files = req.file
    ? [req.file]
    : Array.isArray(req.files)
      ? req.files
      : Object.values(req.files || {}).flat();

  const errors = {};
  for (const file of files) {
    const message = await getImageError(file);
    if (message) (errors[file.fieldname] ||= []).push(message);
  }

  const messages = Object.values(errors).flat();
  if (messages.length) {
    return res.status(422).json({ message: messages[0], errors });
  }
  next();
};

// Turns multer's own errors, such as a file over the limit, into a clear message.
const receive = (parse) => (req, res, next) =>
  parse(req, res, (err) => {
    if (!(err instanceof multer.MulterError)) return next(err);
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? `This image is too large. Please upload an image up to ${MAX_IMAGE_MB} MB.`
        : err.message;
    const errors = err.field ? { [err.field]: [message] } : {};
    return res.status(422).json({ message, errors });
  });

export const upload = {
  single: (...args) => [receive(multerUpload.single(...args)), verifyImages],
  array: (...args) => [receive(multerUpload.array(...args)), verifyImages],
  fields: (...args) => [receive(multerUpload.fields(...args)), verifyImages],
};

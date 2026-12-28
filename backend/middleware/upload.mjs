import multer from "multer";
import path from "path";
import sharp from "sharp";

const storage = multer.memoryStorage();
const multerUpload = multer({ storage });

const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".gif", ".webp"];
const IMAGE_FORMATS = ["jpeg", "png", "gif", "webp"];

const getImageError = async (file) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!IMAGE_EXTENSIONS.includes(ext)) {
    return `"${file.originalname}" is not supported. Please upload JPG, PNG, GIF or WEBP images.`;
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

export const upload = {
  single: (...args) => [multerUpload.single(...args), verifyImages],
  array: (...args) => [multerUpload.array(...args), verifyImages],
  fields: (...args) => [multerUpload.fields(...args), verifyImages],
};

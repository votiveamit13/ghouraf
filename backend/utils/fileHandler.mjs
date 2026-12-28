import fs from "fs";
import path from "path";
import { randomBytes } from "crypto";
import sharp from "sharp";

const extensionGroups = {
  image: [".jpg", ".jpeg", ".jfif", ".png", ".gif", ".webp"],
  document: [".pdf", ".doc", ".docx", ".txt"],
  video: [".mp4", ".mov", ".avi"],
};

export const fileHandler = {
  validateExtension(filename, type) {
    const ext = path.extname(filename).toLowerCase();
    if (!extensionGroups[type]?.includes(ext)) {
      const allowed = extensionGroups[type].join(", ");
      const err = new Error(
        `Invalid file type${ext ? ` (${ext})` : ""}. Please upload only these formats: ${allowed}`
      );
      err.isFileError = true;
      err.statusCode = 400;
      throw err;
    }
  },

  saveFile(file, folderName = "files") {
    const uploadDir = path.join(process.cwd(), "uploads", folderName);

    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const ext = path.extname(file.originalname).toLowerCase();
    const isImage = extensionGroups.image.includes(ext);

    // ✨ Convert only images to webp but keep logic same
    if (isImage) {
      const fileName = `${Date.now()}-${randomBytes(4).toString("hex")}.webp`;
      const fullPath = path.join(uploadDir, fileName);

      // Runs in the background. A failed conversion must be caught here,
      // otherwise the unhandled rejection stops the whole server.
      sharp(file.buffer)
        .webp({ quality: 80 })
        .toFile(fullPath)
        .catch(async (err) => {
          console.error("Error converting to webp:", err.message);
          await fs.promises.writeFile(fullPath, file.buffer);
        })
        .catch((err) => console.error("Error saving image:", err.message));

      return {
        fileName,
        fullPath,
        relativePath: `/uploads/${folderName}/${fileName}`,
      };
    }

    // All non-images behave exactly like before
    const uniqueName = `${Date.now()}-${file.originalname}`;
    const fullPath = path.join(uploadDir, uniqueName);
    fs.writeFileSync(fullPath, file.buffer);

    return {
      fileName: uniqueName,
      fullPath,
      relativePath: `/uploads/${folderName}/${uniqueName}`,
    };
  },
};

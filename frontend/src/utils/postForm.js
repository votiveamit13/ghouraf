import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { auth } from "../firebase";

export const IMAGE_ACCEPT = ".jpg,.jpeg,.jfif,.png,.gif,.webp";
const IMAGE_NAME = /\.(jpe?g|jfif|png|gif|webp)$/i;
const MAX_IMAGE_MB = 10; // Keep in step with backend/middleware/upload.mjs

// Reads the real content, as the server does, because a browser can open files
// (such as a BMP renamed to .jpg) that the server refuses.
const hasImageContent = async (file) => {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const text = String.fromCharCode(...bytes);
  return (
    text.startsWith("\xFF\xD8\xFF") ||
    text.startsWith("\x89PNG") ||
    text.startsWith("GIF8") ||
    (text.startsWith("RIFF") && text.slice(8) === "WEBP")
  );
};

const canOpenImage = (file) =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    const done = (ok) => {
      URL.revokeObjectURL(url);
      resolve(ok);
    };
    img.onload = () => done(true);
    img.onerror = () => done(false);
    img.src = url;
  });

// Splits picked files into usable images and a message about the first bad one.
export const checkImages = async (files) => {
  const valid = [];
  let error;
  for (const file of files) {
    if (!IMAGE_NAME.test(file.name)) {
      error = error || `"${file.name}" is not supported. Please upload JPG, JPEG, JFIF, PNG, GIF or WEBP images.`;
    } else if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      const sizeMb = (Math.ceil((file.size / 1024 / 1024) * 10) / 10).toFixed(1);
      error = error || `"${file.name}" is too large (${sizeMb} MB). Please upload an image up to ${MAX_IMAGE_MB} MB.`;
    } else if (!(await hasImageContent(file).catch(() => false)) || !(await canOpenImage(file))) {
      error = error || `"${file.name}" is damaged or is not a real image. Please choose another image.`;
    } else {
      valid.push(file);
    }
  }
  return { valid, error };
};

// API errors look like { field: ["message"] }. Returns null if there are none.
export const getFieldErrors = (data) => {
  const errors = data?.errors;
  if (!errors || typeof errors !== "object" || Array.isArray(errors)) return null;
  return Object.keys(errors).length ? errors : null;
};

export const getSubmitErrorMessage = (status, data) => {
  if (status === 401) return "Your login has expired. Please log in again to publish your ad.";
  if (status && status < 500 && data?.message) return data.message;
  return "We could not publish your ad right now. Your details are still here, please try again.";
};

// Firebase tokens last one hour, so a long form can outlive the saved one.
export const getAuthToken = async () => {
  try {
    const token = await auth.currentUser?.getIdToken();
    if (token) {
      localStorage.setItem("token", token);
      return token;
    }
  } catch (err) {
    console.error("Could not refresh login:", err);
  }
  return localStorage.getItem("token");
};

const findField = (name) =>
  document.querySelector(`[name="${name}"], [data-field="${name}"]`);

// Call the returned function with an errors object. Once the screen has
// rendered, the topmost field with an error is scrolled into view and focused.
export const useErrorFocus = () => {
  const [target, setTarget] = useState(null);

  useEffect(() => {
    if (!target) return;
    const names = Object.keys(target).filter((name) => target[name]);
    const fields = names.map(findField).filter(Boolean);

    if (!fields.length) {
      if (names.length) toast.error([].concat(target[names[0]])[0]);
      return;
    }

    const first = fields.reduce((a, b) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING ? b : a
    );
    first.focus({ preventScroll: true });
    first.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [target]);

  return useCallback((errors) => setTarget({ ...errors }), []);
};

import { useEffect, useRef, useState } from "react";
import { IMAGE_ACCEPT, checkImages } from "utils/postForm";

// Optional ad image for phones. `value` is a File, a saved image path or "".
export default function MobileImageField({ value, onChange }) {
  const inputRef = useRef(null);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState("");

  useEffect(() => {
    if (!(value instanceof File)) {
      setPreview(value || "");
      return;
    }
    const url = URL.createObjectURL(value);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  const handleChange = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    const { valid, error: imageError } = await checkImages(files);
    setError(imageError || "");
    if (valid.length) onChange(valid[0]);
    else if (inputRef.current) inputRef.current.value = "";
  };

  const handleRemove = () => {
    setError("");
    if (inputRef.current) inputRef.current.value = "";
    onChange("");
  };

  return (
    <div className="mb-4">
      <label htmlFor="mobileImage" className="block text-sm font-medium mb-1">
        Mobile Image (optional)
      </label>
      <input
        id="mobileImage"
        type="file"
        name="mobileImage"
        accept={IMAGE_ACCEPT}
        onChange={handleChange}
        ref={inputRef}
        className="form-control"
      />
      <p className="text-gray-500 text-sm mt-1 mb-0">
        Shown on phones instead of the main image. A square or tall image, such as 1080 × 1080, is easiest to read.
        If empty, phones show the main image.
      </p>
      {error && <p className="text-red-500 text-sm">{error}</p>}

      {preview && (
        <div className="mt-3 p-3 border rounded bg-light">
          <p className="text-black">Mobile Preview</p>
          <img
            src={preview}
            alt="Mobile preview"
            className="w-full max-w-[340px] h-auto max-h-[420px] object-contain rounded-md border"
          />
          <button type="button" onClick={handleRemove} className="btn btn-danger btn-sm mt-2">
            Remove Mobile Image
          </button>
        </div>
      )}
    </div>
  );
}

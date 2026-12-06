"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, User } from "lucide-react";
import {
  uploadImage,
  validateImageFile,
  type ImageUploadFolder,
} from "@/lib/upload";
import { getErrorMessage } from "@/lib/errors";

interface ImageUploaderProps {
  folder: ImageUploadFolder;
  value?: string;
  onChange?: (url: string) => void;
  /** When false, the file is only selected/previewed and the parent uploads it later. */
  autoUpload?: boolean;
  onFileSelected?: (file: File | null) => void;
  onPreviewChange?: (previewUrl: string | null) => void;
  onUploadingChange?: (uploading: boolean) => void;
  variant?: "avatar" | "cover";
  label?: string;
  hint?: string;
  disabled?: boolean;
  className?: string;
}

export default function ImageUploader({
  folder,
  value = "",
  onChange,
  autoUpload = true,
  onFileSelected,
  onPreviewChange,
  onUploadingChange,
  variant = "cover",
  label,
  hint,
  disabled = false,
  className = "",
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const updateUploading = (nextValue: boolean) => {
    setUploading(nextValue);
    onUploadingChange?.(nextValue);
  };

  const clearPreview = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setPreview(null);
    onPreviewChange?.(null);
  };

  const openFilePicker = () => {
    if (disabled || uploading) return;
    inputRef.current?.click();
  };

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError("");

    const validationError = validateImageFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    clearPreview();
    const objectUrl = URL.createObjectURL(file);
    objectUrlRef.current = objectUrl;
    setPreview(objectUrl);
    onPreviewChange?.(objectUrl);
    onFileSelected?.(file);

    if (!autoUpload) return;

    updateUploading(true);
    try {
      const url = await uploadImage(file, folder);
      onChange?.(url);
      clearPreview();
    } catch (uploadError) {
      setError(
        getErrorMessage(uploadError, "فشل رفع الصورة. حاول مرة أخرى."),
      );
    } finally {
      updateUploading(false);
    }
  };

  const handleRemove = () => {
    if (uploading) return;
    clearPreview();
    setError("");
    onFileSelected?.(null);
    onChange?.("");
  };

  const displayUrl = preview || value;
  const input = (
    <input
      ref={inputRef}
      type="file"
      accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
      className="hidden"
      tabIndex={-1}
      onChange={handleFile}
    />
  );

  if (variant === "avatar") {
    return (
      <div className={className}>
        {label && (
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {label}
          </label>
        )}

        <div className="flex items-center gap-4">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border border-primary/15 bg-primary/10 flex items-center justify-center">
            {displayUrl ? (
              <img
                src={displayUrl}
                alt="الصورة الشخصية"
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-8 w-8 text-primary/35" />
            )}

            {uploading && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                <Loader2 className="h-6 w-6 animate-spin text-white" />
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openFilePicker}
                disabled={disabled || uploading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-light transition-colors hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ImagePlus className="h-3.5 w-3.5" />
                )}
                {uploading
                  ? "جارٍ الرفع..."
                  : displayUrl
                    ? "تغيير الصورة"
                    : "رفع صورة"}
              </button>

              {displayUrl && !uploading && (
                <button
                  type="button"
                  onClick={handleRemove}
                  disabled={disabled}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-primary/15 px-3 py-2 text-xs font-medium text-dark/65 transition-colors hover:bg-primary/5 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  إزالة
                </button>
              )}
            </div>

            {hint && <p className="text-[11px] leading-5 text-dark/50">{hint}</p>}
            {error && (
              <p className="text-[11px] font-medium leading-5 text-red-600">
                {error}
              </p>
            )}
          </div>
        </div>

        {input}
      </div>
    );
  }

  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
        </label>
      )}

      <div
        role="button"
        tabIndex={0}
        aria-label="اختيار صورة"
        onClick={openFilePicker}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openFilePicker();
          }
        }}
        className={`group relative flex min-h-44 w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-primary/20 bg-primary/[0.03] transition-colors hover:border-primary/40 hover:bg-primary/[0.05] ${
          disabled || uploading ? "cursor-not-allowed opacity-80" : ""
        }`}
      >
        {displayUrl ? (
          <img
            src={displayUrl}
            alt="صورة الغلاف"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ImagePlus className="h-5 w-5" />
            </span>
            <span className="text-sm font-semibold text-primary/80">
              اضغط لاختيار صورة من جهازك
            </span>
            <span className="text-[11px] text-dark/45">
              JPG أو PNG أو WebP أو GIF أو AVIF
            </span>
          </div>
        )}

        {displayUrl && !uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/35 group-hover:opacity-100">
            <span className="rounded-lg bg-white/95 px-3.5 py-2 text-xs font-semibold text-dark shadow-sm">
              تغيير الصورة
            </span>
          </div>
        )}

        {uploading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/50 text-white">
            <Loader2 className="h-7 w-7 animate-spin" />
            <span className="text-xs font-semibold">جارٍ رفع الصورة...</span>
          </div>
        )}

        {displayUrl && !uploading && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              handleRemove();
            }}
            disabled={disabled}
            className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 shadow-sm transition-colors hover:bg-white"
            title="إزالة الصورة"
          >
            <Trash2 className="h-3.5 w-3.5" />
            إزالة
          </button>
        )}
      </div>

      {hint && <p className="mt-1.5 text-[11px] leading-5 text-dark/50">{hint}</p>}
      {error && (
        <p className="mt-1.5 text-[11px] font-medium leading-5 text-red-600">
          {error}
        </p>
      )}

      {input}
    </div>
  );
}

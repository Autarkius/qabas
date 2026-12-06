import { API_BASE_URL, apiFetch } from "@/lib/api";

export const IMAGE_UPLOAD_FOLDERS = {
  profile: "qabas/profile-pictures",
  cover: "qabas/post-covers",
  inline: "qabas/post-images",
} as const;

export type ImageUploadFolder =
  (typeof IMAGE_UPLOAD_FOLDERS)[keyof typeof IMAGE_UPLOAD_FOLDERS];

export const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/pjpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
    return "صيغة الصورة غير مدعومة. استخدم JPG أو PNG أو WebP أو GIF أو AVIF.";
  }

  if (file.size > MAX_IMAGE_SIZE) {
    return "حجم الصورة كبير جداً. الحد الأقصى هو 10 ميجابايت.";
  }

  return null;
}

interface UploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
}

interface CloudinaryUploadResponse {
  secure_url?: string;
  error?: {
    message?: string;
  };
}

const DELIVERY_TRANSFORMATIONS: Record<ImageUploadFolder, string> = {
  [IMAGE_UPLOAD_FOLDERS.profile]:
    "c_fill,g_face,w_400,h_400,f_auto,q_auto",
  [IMAGE_UPLOAD_FOLDERS.cover]: "c_limit,w_1600,f_auto,q_auto",
  [IMAGE_UPLOAD_FOLDERS.inline]: "c_limit,w_1400,f_auto,q_auto",
};

function addDeliveryTransformation(
  url: string,
  folder: ImageUploadFolder,
): string {
  if (!url.includes("/upload/")) return url;
  return url.replace(
    "/upload/",
    `/upload/${DELIVERY_TRANSFORMATIONS[folder]}/`,
  );
}

/**
 * Requests a short-lived signed upload from our backend, then uploads the
 * image straight to Cloudinary so large files never pass through the API.
 */
export async function uploadImage(
  file: File,
  folder: ImageUploadFolder,
): Promise<string> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const signatureResponse = await apiFetch(
    `${API_BASE_URL}/api/uploads/signature`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folder }),
    },
  );

  const signatureData = (await signatureResponse
    .json()
    .catch(() => null)) as (UploadSignature & { error?: string }) | null;

  if (!signatureResponse.ok) {
    throw new Error(
      signatureData?.error || "تعذر تجهيز عملية رفع الصورة. حاول مرة أخرى.",
    );
  }

  if (
    !signatureData?.cloudName ||
    !signatureData.apiKey ||
    !signatureData.signature
  ) {
    throw new Error("استجابة رفع الصورة من السيرفر غير صالحة.");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", signatureData.apiKey);
  formData.append("timestamp", String(signatureData.timestamp));
  formData.append("signature", signatureData.signature);
  formData.append("folder", signatureData.folder);

  const cloudinaryResponse = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      signatureData.cloudName,
    )}/image/upload`,
    {
      method: "POST",
      body: formData,
    },
  );

  const cloudinaryData = (await cloudinaryResponse
    .json()
    .catch(() => null)) as CloudinaryUploadResponse | null;

  if (!cloudinaryResponse.ok || !cloudinaryData?.secure_url) {
    throw new Error(
      cloudinaryData?.error?.message || "فشل رفع الصورة. حاول مرة أخرى.",
    );
  }

  return addDeliveryTransformation(cloudinaryData.secure_url, folder);
}

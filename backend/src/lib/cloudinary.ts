import { v2 as cloudinary } from "cloudinary";

interface CloudinaryCredentials {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

function parseCloudinaryUrl(value: string): CloudinaryCredentials | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "cloudinary:") return null;

    const apiKey = decodeURIComponent(url.username);
    const apiSecret = decodeURIComponent(url.password);
    const cloudName = decodeURIComponent(url.hostname);

    if (!apiKey || !apiSecret || !cloudName) return null;

    return { cloudName, apiKey, apiSecret };
  } catch {
    return null;
  }
}

function readCredentials(): CloudinaryCredentials | null {
  if (process.env.CLOUDINARY_URL) {
    const parsed = parseCloudinaryUrl(process.env.CLOUDINARY_URL);
    if (parsed) return parsed;
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) return null;

  return { cloudName, apiKey, apiSecret };
}

const credentials = readCredentials();

if (credentials) {
  cloudinary.config({
    cloud_name: credentials.cloudName,
    api_key: credentials.apiKey,
    api_secret: credentials.apiSecret,
    secure: true,
  });
}

export function getCloudinaryCredentials(): CloudinaryCredentials {
  if (!credentials) {
    throw new Error(
      "Cloudinary is not configured. Set CLOUDINARY_URL (or CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET).",
    );
  }

  return credentials;
}

export function createUploadSignature(
  params: Record<string, string | number>,
): string {
  const { apiSecret } = getCloudinaryCredentials();
  return cloudinary.utils.api_sign_request(params, apiSecret);
}

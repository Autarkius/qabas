export const SITE_NAME = "مدونة قبس";

export const SITE_DESCRIPTION = "أطلق العنان لقلمك";

export const SITE_OG_IMAGE = "/qabasLogo.png";
export const SITE_OG_IMAGE_WIDTH = 1506;
export const SITE_OG_IMAGE_HEIGHT = 941;

export const SITE_LOCALE = "ar_AR";

/**
 * Canonical origin used by metadataBase and absolute share links.
 * Priority: explicit env var → Vercel production domain → local development.
 */
export function getSiteUrl(): URL {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      return new URL(configured);
    } catch {
      // Ignore a malformed env value and fall back to platform defaults.
    }
  }

  const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelDomain) {
    return new URL(`https://${vercelDomain}`);
  }

  return new URL("http://localhost:3000");
}

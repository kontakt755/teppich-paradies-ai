export type ImageStatus = "ok" | "missing" | "placeholder";

const PLACEHOLDER_MARKERS = ["default-image", "gallery_preview"];

export function decodeImageUrl(rawSrc: string): string | null {
  const lastSegment = rawSrc.split("/").pop();
  if (!lastSegment) return null;
  // Strip query string (everything from ? onward)
  const withoutQuery = lastSegment.split("?")[0] ?? lastSegment;
  // Strip file extension (e.g. .webp, .jpg)
  const segment = withoutQuery.replace(/\.\w+$/, "");
  try {
    const padded = segment + "=".repeat((4 - (segment.length % 4)) % 4);
    const decoded = Buffer.from(padded, "base64url").toString("utf-8");
    return decoded.startsWith("http") ? decoded : null;
  } catch {
    return null;
  }
}

export function resolveImage(rawSrc: string | null): {
  imageUrl: string | null;
  imageStatus: ImageStatus;
} {
  if (!rawSrc) return { imageUrl: null, imageStatus: "missing" };
  if (PLACEHOLDER_MARKERS.some((marker) => rawSrc.includes(marker))) {
    return { imageUrl: null, imageStatus: "placeholder" };
  }
  const imageUrl = decodeImageUrl(rawSrc);
  return imageUrl ? { imageUrl, imageStatus: "ok" } : { imageUrl: null, imageStatus: "missing" };
}

import { sanitizeSafeUrl } from "@/lib/security";

function extractDriveFileId(source: string): string | null {
  let fileId: string | null = null;
  try {
    const parsed = new URL(source);
    if (parsed.hostname === "drive.google.com") {
      fileId = parsed.pathname.match(/^\/file\/d\/([\w-]+)/)?.[1] ?? parsed.searchParams.get("id");
    }
  } catch {
    // Local PDF paths do not need conversion.
  }
  return fileId && /^[\w-]+$/.test(fileId) ? fileId : null;
}

export function pdfLinks(url: string) {
  const source = sanitizeSafeUrl(url, { allowLocalHttp: true, allowRelative: true });
  if (!source) {
    return { preview: "", download: "", isDrive: false };
  }

  const fileId = extractDriveFileId(source);
  if (fileId) {
    return {
      preview: `https://drive.google.com/file/d/${fileId}/preview`,
      download: `https://drive.google.com/uc?export=download&id=${fileId}`,
      isDrive: true,
    };
  }
  return { preview: source, download: source, isDrive: false };
}

export function driveViewUrl(url: string): string {
  const source = sanitizeSafeUrl(url, { allowLocalHttp: true, allowRelative: true });
  if (!source) return "";
  const fileId = extractDriveFileId(source);
  return fileId ? `https://drive.google.com/file/d/${fileId}/view` : "";
}

export function driveViewerFallbackUrl(url: string): string {
  const source = sanitizeSafeUrl(url, { allowLocalHttp: true, allowRelative: true });
  if (!source) return "";
  const fileId = extractDriveFileId(source);
  if (!fileId) return "";
  const target = encodeURIComponent(`https://drive.google.com/uc?export=download&id=${fileId}`);
  return `https://docs.google.com/gview?embedded=true&url=${target}`;
}

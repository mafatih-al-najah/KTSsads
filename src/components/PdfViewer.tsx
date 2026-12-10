import { useEffect, useState } from "react";
import { Download, ExternalLink, FileText, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { driveViewerFallbackUrl, driveViewUrl, pdfLinks } from "@/lib/pdf-links";
import { DownloadChoices } from "@/components/DownloadChoices";

export function PdfViewer({
  url,
  title,
  telegramUrl,
  downloadUrl,
}: {
  url: string;
  title: string;
  telegramUrl?: string;
  downloadUrl?: string;
}) {
  const [useFallbackViewer, setUseFallbackViewer] = useState(false);

  useEffect(() => {
    setUseFallbackViewer(false);
  }, [url]);

  const links = pdfLinks(url);
  const driveOpenUrl = driveViewUrl(url);
  const fallbackViewerUrl = driveViewerFallbackUrl(url);

  if (!links.preview)
    return (
      <div className="border-y py-16 text-center">
        <p className="mb-4 text-muted-foreground">لا يوجد ملف للعرض</p>
        {telegramUrl !== undefined && (
          <DownloadChoices title={title} parts={[{ label: title, url, telegramUrl }]} />
        )}
      </div>
    );

  const downloadLinks = downloadUrl?.trim() ? pdfLinks(downloadUrl) : links;
  const filename = title.endsWith(".pdf") ? title : `${title}.pdf`;
  const iframeSrc = useFallbackViewer && fallbackViewerUrl ? fallbackViewerUrl : links.preview;

  return (
    <section className="overflow-hidden rounded-3xl border border-border/80 bg-card/95 shadow-glow backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b bg-secondary/50 px-5 py-4 md:px-7">
        <div className="flex items-center gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand text-primary-foreground shadow-sm">
            <FileText className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-base font-extrabold sm:text-lg">{title}</h2>
            <p className="text-xs text-muted-foreground sm:text-sm">
              تصفّح الصفحات هنا دون مغادرة الموقع
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {fallbackViewerUrl && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setUseFallbackViewer((prev) => !prev)}
              className="rounded-full text-xs sm:text-sm"
            >
              <RefreshCw className="h-4 w-4" />
              {useFallbackViewer ? "العودة لعارض Drive" : "العارض البديل"}
            </Button>
          )}
          {driveOpenUrl && (
            <Button asChild variant="outline" className="rounded-full text-xs sm:text-sm">
              <a href={driveOpenUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4" />
                فتح في Google Drive
              </a>
            </Button>
          )}
          {telegramUrl !== undefined ? (
            <DownloadChoices
              title={title}
              parts={[{ label: title, url, telegramUrl }]}
              className="btn-lime text-sm"
            />
          ) : (
            <Button asChild className="btn-lime text-sm">
              <a
                href={downloadLinks.download || links.download}
                download={downloadLinks.isDrive ? undefined : filename}
                target={downloadLinks.isDrive ? "_blank" : undefined}
                rel="noopener noreferrer"
              >
                <Download className="h-4 w-4" />
                {downloadLinks.isDrive ? "تحميل عبر Google Drive" : "تحميل الملف"}
              </a>
            </Button>
          )}
        </div>
      </div>
      <div className="bg-muted/25 p-2 sm:p-3 md:p-4">
        <iframe
          key={iframeSrc}
          src={iframeSrc}
          title={title}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          className="h-[78vh] min-h-[540px] w-full rounded-2xl border bg-background"
          allow="autoplay"
        />
        {fallbackViewerUrl && (
          <p className="mt-2.5 text-center text-xs text-muted-foreground">
            إذا منع متصفحك عرض المعاينة بسبب إعدادات الكوكيز، اضغط على «العارض البديل» بالأعلى أو
            افتح الملف في Google Drive.
          </p>
        )}
      </div>
    </section>
  );
}

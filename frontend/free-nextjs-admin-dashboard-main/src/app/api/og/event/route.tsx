import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const cover = searchParams.get("cover")?.trim();
  const title = searchParams.get("title")?.trim() || "Hala Group";
  const locale = (searchParams.get("locale") || "ar").toLowerCase();
  const isAr = locale === "ar";

  let coverDataUri: string | null = null;
  if (cover && (cover.startsWith("https://") || cover.startsWith("http://"))) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(cover, { signal: controller.signal });
      clearTimeout(timeout);
      if (res.ok) {
        const contentType = res.headers.get("content-type") || "image/png";
        if (contentType.startsWith("image/") && !contentType.includes("webp")) {
          const buf = Buffer.from(await res.arrayBuffer());
          coverDataUri = `data:${contentType};base64,${buf.toString("base64")}`;
        }
      }
    } catch {
      coverDataUri = null;
    }
  }

  const brandLabel = isAr ? "هلا جروب" : "Hala Group";

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0f172a",
          color: "#ffffff",
          padding: "40px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "20px",
            overflow: "hidden",
            background: "#1e293b",
          }}
        >
          {coverDataUri ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverDataUri}
              alt={title}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
              }}
            />
          ) : (
            <div
              style={{
                display: "flex",
                fontSize: "48px",
                fontWeight: 700,
                textAlign: "center",
                padding: "0 48px",
              }}
            >
              {title}
            </div>
          )}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: "20px",
            fontSize: "24px",
            color: "#cbd5e1",
          }}
        >
          <span>{title}</span>
          <span style={{ color: "#f87171", fontWeight: 700 }}>{brandLabel}</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
      },
    }
  );
}

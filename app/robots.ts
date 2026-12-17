import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  if (!process.env.APP_URL) throw new Error("APP_URL is not defined");
  const base = process.env.APP_URL;
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/terms", "/privacy", "/safety", "/mentions-legales", "/contact"],
        disallow: ["/admin", "/api", "/dashboard", "/profile", "/rooms", "/messages", "/connections"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}

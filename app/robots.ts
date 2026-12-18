import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  if (!process.env.APP_URL) throw new Error("APP_URL is not defined");
  const base = process.env.APP_URL;
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/explore", "/terms", "/privacy", "/safety", "/mentions-legales", "/contact"],
        disallow: ["/admin", "/api", "/connections", "/dashboard", "/discover", "/groups", "/messages", "/players", "/profile", "/rooms", "/settings"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}

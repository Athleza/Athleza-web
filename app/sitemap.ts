import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!process.env.APP_URL) throw new Error("APP_URL is not defined");
  const base = process.env.APP_URL;
  return ["", "/explore", "/login", "/register", "/terms", "/privacy", "/safety", "/mentions-legales", "/contact"].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: "monthly" as const,
    priority: path === "" ? 1 : 0.5,
  }));
}

import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!process.env.APP_URL) throw new Error("APP_URL is not defined");
  const base = process.env.APP_URL;
  return [
    "",
    "/toulouse",
    "/explore",
    "/login",
    "/register",
    "/terms",
    "/privacy",
    "/safety",
    "/mentions-legales",
    "/contact",
  ].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: path === "" || path === "/toulouse" || path === "/explore" ? ("weekly" as const) : ("monthly" as const),
    priority: path === "" ? 1 : path === "/toulouse" ? 0.9 : path === "/explore" ? 0.8 : 0.5,
  }));
}

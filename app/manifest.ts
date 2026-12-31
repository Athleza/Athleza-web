import type { MetadataRoute } from "next";
import { APP_NAME } from "@/lib/site-config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: APP_NAME,
    short_name: APP_NAME,
    description: "Connect with local athletes, sports partners, and active training groups.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#02061E",
    theme_color: "#C1EE69",
    categories: ["sports", "fitness", "social"],
    icons: [
      { src: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Discover Athletes",
        short_name: "Discover",
        url: "/discover",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Sports Groups",
        short_name: "Groups",
        url: "/groups",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Messages",
        short_name: "Messages",
        url: "/messages",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}

import type { MetadataRoute } from "next";
import { APP_NAME } from "@/lib/site-config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: APP_NAME,
    description: "Connect with athletes and sports communities.",
    start_url: "/",
    display: "standalone",
    background_color: "#020617",
    theme_color: "#a3e635",
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}

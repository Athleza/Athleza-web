import type { Metadata } from "next";
import { APP_NAME } from "@/lib/site-config";
export const metadata: Metadata = { title: "Rooms", description: `Message your connected ${APP_NAME} training partners.` };
export default function Layout({ children }: { children: React.ReactNode }) { return children; }

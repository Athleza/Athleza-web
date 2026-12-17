import type { Metadata } from "next";
import { APP_NAME } from "@/lib/site-config";
export const metadata: Metadata = { title: "Log in", description: `Log in to your ${APP_NAME} sports community.` };
export default function Layout({ children }: { children: React.ReactNode }) { return children; }

import type { Metadata } from "next";
import { APP_NAME } from "@/lib/site-config";
export const metadata: Metadata = { title: "Create account", description: `Create a ${APP_NAME} athlete profile.` };
export default function Layout({ children }: { children: React.ReactNode }) { return children; }

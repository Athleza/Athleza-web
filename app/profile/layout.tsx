import type { ReactNode } from "react";
import type { Metadata } from "next";
import { APP_NAME } from "@/lib/site-config";

export const metadata: Metadata = { title: "Profile", description: `Manage your ${APP_NAME} athlete profile.` };

export default function ProfileLayout({ children }: { children: ReactNode }) {
  return children;
}

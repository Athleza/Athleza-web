import type { Metadata } from "next";
import "./globals.css";
import { cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/site-config";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ApplicationFrame } from "@/components/layout/application-frame";

if (!process.env.APP_URL) throw new Error("APP_URL is not defined");

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL),
  title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
  description: "Connect with athletes, training partners, and sports communities.",
  applicationName: APP_NAME,
  openGraph: { type: "website", siteName: APP_NAME, title: APP_NAME, description: "Connect with athletes, training partners, and sports communities." },
  twitter: { card: "summary", title: APP_NAME, description: "Connect with athletes, training partners, and sports communities." },
  alternates: { canonical: "/" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("dark h-full antialiased")}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <TooltipProvider>
          <ApplicationFrame>{children}</ApplicationFrame>
        </TooltipProvider>
      </body>
    </html>
  );
}

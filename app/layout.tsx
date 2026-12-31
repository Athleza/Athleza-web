import type { Metadata, Viewport } from "next";
import "./globals.css";
import { cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/site-config";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ApplicationFrame } from "@/components/layout/application-frame";
import { InstallAppBanner } from "@/components/pwa/install-app-banner";
import { I18nProvider } from "@/components/providers/i18n-provider";
import { LOCALE_METADATA } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n/server";

if (!process.env.APP_URL) throw new Error("APP_URL is not defined");

export const viewport: Viewport = {
  themeColor: "#02061E",
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL),
  title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
  description: "Connect with athletes, training partners, and sports communities.",
  applicationName: APP_NAME,
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: APP_NAME,
  },
  openGraph: { type: "website", siteName: APP_NAME, title: APP_NAME, description: "Connect with athletes, training partners, and sports communities." },
  twitter: { card: "summary_large_image", title: APP_NAME, description: "Connect with athletes, training partners, and sports communities." },
  alternates: { canonical: "/" },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getServerLocale();
  const dir = LOCALE_METADATA[locale].dir;

  return (
    <html
      lang={locale}
      dir={dir}
      suppressHydrationWarning
      className={cn("dark h-full antialiased")}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <I18nProvider initialLocale={locale}>
          <TooltipProvider>
            <ApplicationFrame>{children}</ApplicationFrame>
            <InstallAppBanner />
          </TooltipProvider>
        </I18nProvider>
      </body>
    </html>
  );
}

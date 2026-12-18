"use client";

import { useState } from "react";
import { LogOut, Menu, X } from "lucide-react";

import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { BrandLink } from "@/components/layout/navbar/brand-link";
import { APP_NAME } from "@/lib/site-config";
import { MessagesButton } from "@/components/layout/navbar/messages-button";
import { NotificationsButton } from "@/components/layout/navbar/notifications-button";
import { NavLinks } from "@/components/layout/navbar/nav-links";
import type { NavigationItem } from "@/components/layout/navbar/navigation-items";
import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import type { BrowserAlertPermission } from "@/hooks/use-notifications";
import type { AppNotification } from "@/lib/sessions/types";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type MobileNavbarProps = {
  items: readonly NavigationItem[];
  pathname: string;
  pendingRequestsCount: number;
  unreadCount: number;
  notifications: AppNotification[];
  unreadNotificationsCount: number;
  browserPermission: BrowserAlertPermission;
  browserAlertsEnabled: boolean;
  onEnableBrowserAlerts: () => Promise<void>;
  onMarkNotificationRead: (id?: string) => Promise<void>;
  showLogout: boolean;
  onLogout: () => void;
};

export function MobileNavbar(props: MobileNavbarProps) {
  const [open, setOpen] = useState(false);
  const { messages, format } = useI18n();

  async function handleLogout() {
    setOpen(false);
    await props.onLogout();
  }

  return (
    <div className="mx-auto flex h-15 max-w-7xl items-center justify-between px-4 md:hidden">
      <BrandLink />
      <div className="flex items-center gap-1.5">
        <LanguageSwitcher compact />
        <NotificationsButton
          notifications={props.notifications}
          unreadCount={props.unreadNotificationsCount}
          browserPermission={props.browserPermission}
          browserAlertsEnabled={props.browserAlertsEnabled}
          onEnableBrowserAlerts={props.onEnableBrowserAlerts}
          onMarkRead={props.onMarkNotificationRead}
        />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            render={<Button variant="ghost" size="icon-lg" aria-label={messages.nav.openMenu} />}
          >
            <Menu aria-hidden="true" className="size-5" />
          </SheetTrigger>
          <SheetContent
            side="right"
            aria-label={messages.nav.mobileNav}
            showCloseButton={false}
            className="w-[min(88vw,22rem)] border-border bg-background/95 backdrop-blur-xl"
          >
            <SheetClose
              render={
                <Button
                  variant="ghost"
                  size="icon-lg"
                  aria-label={messages.nav.closeMenu}
                  className="absolute top-3.5 end-3.5"
                />
              }
            >
              <X aria-hidden="true" className="size-5" />
            </SheetClose>
            <SheetHeader className="border-b border-border px-5 py-5 pe-14">
              <SheetTitle><BrandLink /></SheetTitle>
              <SheetDescription>{format(messages.nav.accountNavDesc, { appName: APP_NAME })}</SheetDescription>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto px-3 py-4">
              <NavLinks {...props} orientation="mobile" onNavigate={() => setOpen(false)} />
            </div>
            {props.showLogout && (
              <SheetFooter className="border-t border-border px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                <div className="flex items-center gap-2">
                  <MessagesButton
                    unreadCount={props.unreadCount}
                    onNavigate={() => setOpen(false)}
                  />
                  <Button variant="outline" size="lg" className="flex-1 justify-start" onClick={handleLogout}>
                    <LogOut aria-hidden="true" data-icon="inline-start" />
                    {messages.nav.logOut}
                  </Button>
                </div>
              </SheetFooter>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}

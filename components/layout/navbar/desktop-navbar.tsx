"use client";

import { LogOut } from "lucide-react";

import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { BrandLink } from "@/components/layout/navbar/brand-link";
import { APP_NAME } from "@/lib/site-config";
import { MessagesButton } from "@/components/layout/navbar/messages-button";
import { NotificationsButton } from "@/components/layout/navbar/notifications-button";
import { NavLinks } from "@/components/layout/navbar/nav-links";
import type { NavigationItem } from "@/components/layout/navbar/navigation-items";
import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import { Surface } from "@/components/ui/surface";
import type { BrowserAlertPermission } from "@/hooks/use-notifications";
import type { AppNotification } from "@/lib/sessions/types";

type DesktopNavbarProps = {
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

export function DesktopNavbar(props: DesktopNavbarProps) {
  const { messages, format } = useI18n();

  return (
    <div className="mx-auto hidden h-16 max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-6 md:grid">
      <BrandLink className="justify-self-start" />
      <Surface variant="glass" className="rounded-2xl border-border/70 px-1.5 py-1">
        <NavLinks {...props} orientation="desktop" />
      </Surface>
      <div className="flex items-center gap-1.5 justify-self-end">
        <LanguageSwitcher compact />
        <NotificationsButton
          notifications={props.notifications}
          unreadCount={props.unreadNotificationsCount}
          browserPermission={props.browserPermission}
          browserAlertsEnabled={props.browserAlertsEnabled}
          onEnableBrowserAlerts={props.onEnableBrowserAlerts}
          onMarkRead={props.onMarkNotificationRead}
        />
        <MessagesButton unreadCount={props.unreadCount} />
        {props.showLogout && (
          <Button
            variant="ghost"
            size="sm"
            onClick={props.onLogout}
            aria-label={format(messages.nav.logOutAria, { appName: APP_NAME })}
          >
            <LogOut aria-hidden="true" data-icon="inline-start" />
            {messages.nav.logOut}
          </Button>
        )}
      </div>
    </div>
  );
}

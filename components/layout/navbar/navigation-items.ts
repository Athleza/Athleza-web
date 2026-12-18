import type { LucideIcon } from "lucide-react";
import { Compass, LayoutDashboard, ShieldHalf, UserRound, UsersRound } from "lucide-react";

export type NavigationItemKey = "dashboard" | "discover" | "groups" | "connections" | "profile";

export type NavigationItem = {
  key: NavigationItemKey;
  label: string;
  href: string;
  icon: LucideIcon;
  matchChildren?: boolean;
};

export const navigationItems = [
  { key: "dashboard", label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { key: "discover", label: "Discover", href: "/discover", icon: Compass },
  { key: "groups", label: "Groups", href: "/groups", icon: ShieldHalf, matchChildren: true },
  { key: "connections", label: "Connections", href: "/connections", icon: UsersRound },
  { key: "profile", label: "Profile", href: "/profile", icon: UserRound, matchChildren: true },
] satisfies readonly NavigationItem[];

export function isNavigationItemActive(item: NavigationItem, pathname: string) {
  return item.matchChildren
    ? pathname === item.href || pathname.startsWith(`${item.href}/`)
    : pathname === item.href;
}

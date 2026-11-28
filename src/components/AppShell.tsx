"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Bot,
  Building2,
  FileSpreadsheet,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  Mic,
  Settings,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { cn } from "@/components/ui";

export interface UserInfo {
  id: string;
  name: string;
  email: string;
  mobile: string | null;
  emailVerified: boolean;
  hasCompletedWelcome: boolean;
  activeBusinessId: string | null;
}

export interface BusinessInfo {
  id: string;
  ownerId: string;
  storeName: string;
  ownerName: string;
  category: string;
  description: string | null;
  location: string;
  currency: string;
  preferredLanguage: string;
  financialYearStart: string;
  openingDate: string | null;
  briefingTime: string;
  notificationsEnabled: boolean;
  voiceAutoSpeak: boolean;
}

interface AppContextValue {
  user: UserInfo | null;
  businesses: BusinessInfo[];
  activeBusiness: BusinessInfo | null;
  loading: boolean;
  refresh: () => Promise<void>;
  switchBusiness: (businessId: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue>({
  user: null,
  businesses: [],
  activeBusiness: null,
  loading: true,
  refresh: async () => {},
  switchBusiness: async () => {},
});

export function useAppContext() {
  return useContext(AppContext);
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/voice-assistant", label: "Voice Assistant", icon: Mic },
  { href: "/voice-ledger", label: "Voice Ledger", icon: BookOpen },
  { href: "/transactions", label: "Transactions", icon: ListOrdered },
  { href: "/analytics", label: "Financial Analytics", icon: BarChart3 },
  { href: "/profit-leaks", label: "Profit Leak Detection", icon: AlertTriangle },
  { href: "/simulator", label: "What-If Simulator", icon: SlidersHorizontal },
  { href: "/advisor", label: "AI Business Advisor", icon: Bot },
  { href: "/briefings", label: "Smart Briefings", icon: Sparkles },
  { href: "/reports", label: "Reports", icon: FileSpreadsheet },
  { href: "/business-profile", label: "Business Profile", icon: Building2 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [businesses, setBusinesses] = useState<BusinessInfo[]>([]);
  const [activeBusiness, setActiveBusiness] = useState<BusinessInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setUser(data.user);
      setBusinesses(data.businesses ?? []);
      setActiveBusiness(data.activeBusiness ?? null);

      if ((!data.businesses || data.businesses.length === 0) && pathname !== "/setup") {
        router.push("/setup");
      }
    } finally {
      setLoading(false);
    }
  }, [pathname, router]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const switchBusiness = async (businessId: string) => {
    const res = await fetch("/api/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activeBusinessId: businessId }),
    });
    if (res.ok) {
      await refresh();
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2]">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#D5E4DB] border-t-[#143D2B]" />
          <p className="text-sm font-medium text-[#54625A]">
            Loading your business workspace...
          </p>
        </div>
      </div>
    );
  }

  return (
    <AppContext.Provider
      value={{ user, businesses, activeBusiness, loading, refresh, switchBusiness }}
    >
      <div className="min-h-screen bg-[#FAF7F2] text-[#1C2420] lg:flex">
        {/* Desktop Sidebar */}
        <aside className="no-print hidden lg:flex lg:w-72 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#E4DFD5] lg:bg-white">
          <div className="flex items-center justify-between border-b border-[#EFEAE0] px-5 py-4">
            <Link href="/dashboard">
              <BrandLogo />
            </Link>
          </div>

          {businesses.length > 0 && (
            <div className="border-b border-[#EFEAE0] px-4 py-3">
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#54625A]">
                Active Store
              </label>
              <select
                value={activeBusiness?.id ?? ""}
                onChange={(e) => switchBusiness(e.target.value)}
                aria-label="Select active business"
                className="w-full rounded-xl border border-[#D8D1C4] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold text-[#143D2B] focus:border-[#143D2B] focus:outline-none"
              >
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.storeName}
                  </option>
                ))}
              </select>
            </div>
          )}

          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                    active
                      ? "bg-[#143D2B] text-white shadow-sm"
                      : "text-[#35423B] hover:bg-[#E7EFEA]/70 hover:text-[#143D2B]"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active ? "text-[#C4833D]" : "text-[#54625A]"
                    )}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-[#EFEAE0] p-3">
            <div className="mb-2 rounded-xl bg-[#FAF7F2] px-3 py-2 text-xs">
              <p className="font-semibold text-[#1C2420] truncate">
                {user?.name || "Owner"}
              </p>
              <p className="text-[#54625A] truncate">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#9B2C2C] transition hover:bg-[#FBEAEA] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </aside>

        {/* Mobile Header */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-[#E4DFD5] bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <Link href="/dashboard">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-2">
            {activeBusiness && (
              <span className="max-w-[130px] truncate rounded-full bg-[#E7EFEA] px-2.5 py-1 text-xs font-semibold text-[#143D2B]">
                {activeBusiness.storeName}
              </span>
            )}
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl border border-[#E4DFD5] p-2 text-[#143D2B]"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="no-print fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-[#EFEAE0] px-4 py-3">
                <BrandLogo />
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-[#54625A]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {businesses.length > 0 && (
                <div className="border-b border-[#EFEAE0] px-4 py-3">
                  <select
                    value={activeBusiness?.id ?? ""}
                    onChange={(e) => {
                      switchBusiness(e.target.value);
                      setMobileMenuOpen(false);
                    }}
                    className="w-full rounded-xl border border-[#D8D1C4] bg-[#FAF7F2] px-3 py-2 text-sm font-semibold text-[#143D2B]"
                  >
                    {businesses.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.storeName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <nav className="flex-1 space-y-1 overflow-y-auto p-3">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium",
                        active
                          ? "bg-[#143D2B] text-white"
                          : "text-[#35423B] hover:bg-[#E7EFEA]"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              <div className="border-t border-[#EFEAE0] p-3">
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#9B2C2C] hover:bg-[#FBEAEA]"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="min-w-0 flex-1 pb-24 lg:pb-10">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
        </main>

        {/* Mobile Bottom Quick Navigation */}
        <nav className="no-print fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[#E4DFD5] bg-white/95 py-2 backdrop-blur lg:hidden">
          {[
            { href: "/dashboard", label: "Home", icon: LayoutDashboard },
            { href: "/voice-assistant", label: "Voice", icon: Mic },
            { href: "/voice-ledger", label: "Ledger", icon: BookOpen },
            { href: "/profit-leaks", label: "Leaks", icon: AlertTriangle },
            { href: "/simulator", label: "Simulate", icon: SlidersHorizontal },
          ].map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium",
                  active ? "text-[#143D2B]" : "text-[#54625A]"
                )}
              >
                <Icon
                  className={cn(
                    "h-5 w-5",
                    active ? "text-[#C4833D]" : "text-[#54625A]"
                  )}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </AppContext.Provider>
  );
}

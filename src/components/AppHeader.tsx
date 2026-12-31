"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, LogOut, Check, ChevronDown } from "lucide-react";
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts";
import { getInitials } from "@/lib/format";
import type { PublicUserDTO } from "@/lib/types";

export function UserMenu({
  user,
  onAfterSwitch,
}: {
  user: PublicUserDTO;
  onAfterSwitch?: () => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  async function handleSwitch(email: string, password: string) {
    if (email === user.email) {
      setOpen(false);
      return;
    }
    setSwitching(email);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        setOpen(false);
        if (onAfterSwitch) {
          onAfterSwitch();
        } else {
          router.push("/");
          router.refresh();
        }
      }
    } finally {
      setSwitching(null);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-2.5 text-sm font-medium text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span
          className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold text-white"
          style={{ backgroundColor: user.avatarColor }}
        >
          {getInitials(user.name)}
        </span>
        <span className="hidden max-w-[120px] truncate sm:inline">{user.name}</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
        >
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-semibold text-slate-900">{user.name}</p>
            <p className="text-xs text-slate-500">{user.email}</p>
          </div>

          <div className="px-2 py-2">
            <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Switch demo account
            </p>
            {DEMO_ACCOUNTS.map((acct) => {
              const isCurrent = acct.email === user.email;
              return (
                <button
                  key={acct.email}
                  type="button"
                  disabled={switching !== null}
                  onClick={() => handleSwitch(acct.email, acct.password)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm transition hover:bg-slate-50 disabled:opacity-60"
                >
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                    style={{ backgroundColor: acct.avatarColor }}
                  >
                    {getInitials(acct.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-slate-900">{acct.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {acct.email} · {acct.roleHint}
                    </p>
                  </div>
                  {isCurrent && <Check className="h-4 w-4 text-blue-600" />}
                  {switching === acct.email && (
                    <span className="text-[11px] text-slate-400">...</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="border-t border-slate-100 p-2">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function BrandMark() {
  return (
    <Link href="/" className="flex items-center gap-2.5 group">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs transition group-hover:bg-blue-700">
        <FileText className="h-5 w-5" />
      </div>
      <div className="leading-tight">
        <p className="text-sm font-semibold tracking-tight text-slate-900">Ajaia Docs</p>
        <p className="text-[11px] text-slate-500">Collaborative editor</p>
      </div>
    </Link>
  );
}

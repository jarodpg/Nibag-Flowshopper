"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FaChevronDown, FaUser } from "react-icons/fa";

const ITEM = "block w-full text-left px-4 min-h-11 flex items-center text-[#0F3D2E] font-medium hover:bg-[#EEF3EF] focus-visible:bg-[#EEF3EF]";

export default function UserMenu({ label, isStaff }: { label: string; isStaff: boolean }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent && event.key !== "Escape") return;
      if (event instanceof MouseEvent && root.current?.contains(event.target as Node)) return;
      setOpen(false);
      if (event instanceof KeyboardEvent) button.current?.focus();
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.reload();
  }

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="user-menu"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-full text-[#0F3D2E] font-semibold text-[15px] px-3 min-h-11 hover:bg-[#EEF3EF]"
      >
        <FaUser aria-hidden /> {label} <FaChevronDown aria-hidden className="text-xs" />
      </button>
      {open && (
        <ul id="user-menu" className="absolute right-0 mt-2 min-w-52 rounded-2xl border border-[#E4E4DC] bg-white py-2 shadow-lg z-20">
          <li><Link href="/mes-donnees" className={ITEM}>Mes données</Link></li>
          {isStaff && <li><Link href="/backoffice" className={ITEM}>Back-office</Link></li>}
          <li><button type="button" onClick={logout} className={ITEM}>Se déconnecter</button></li>
        </ul>
      )}
    </div>
  );
}

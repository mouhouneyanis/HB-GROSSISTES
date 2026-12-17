"use client";

import Image from "next/image";
import Link from "next/link";

interface NavbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export default function Navbar({ searchQuery, onSearchChange }: NavbarProps) {
  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: "rgba(10, 10, 10, 0.92)",
        borderColor: "var(--brand-border)",
      }}
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Logo circulaire + Identité */}
        <Link href="/" className="flex items-center gap-3">
          <div
            className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border-2"
            style={{ borderColor: "var(--brand-orange)" }}
          >
            <Image
              src="/logo.jpg"
              alt="H Men's Fashion Wholesale"
              fill
              className="object-cover"
            />
          </div>
          <div>
            <span
              className="block text-base font-extrabold tracking-wide uppercase"
              style={{ color: "var(--brand-orange)" }}
            >
              HB GROSISTE
            </span>
            <span
              className="block text-xs font-medium tracking-widest uppercase"
              style={{ color: "var(--brand-muted)" }}
            >
              Wholesale · ملابس رجال
            </span>
          </div>
        </Link>

        {/* Barre de recherche + Icône accès gestion articles (/admin) */}
        <div className="flex w-full items-center gap-2.5 sm:w-auto sm:flex-1 sm:justify-end">
          <div className="relative w-full sm:max-w-md">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Rechercher un ensemble, chaussures, réf (SKU)..."
              className="w-full rounded-xl border py-2.5 pl-4 pr-10 text-sm outline-none transition"
              style={{
                backgroundColor: "var(--brand-surface)",
                borderColor: searchQuery
                  ? "var(--brand-orange)"
                  : "var(--brand-border)",
                color: "var(--brand-cream)",
              }}
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Effacer la recherche"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold"
                style={{ color: "var(--brand-orange)" }}
              >
                ✕
              </button>
            ) : (
              <span
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm"
                style={{ color: "var(--brand-gold)" }}
              >
                🔍
              </span>
            )}
          </div>

          <Link
            href="/admin"
            title="Connexion gestion des articles"
            aria-label="Connexion gestion des articles"
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border transition hover:scale-105"
            style={{
              backgroundColor: "var(--brand-surface)",
              borderColor: "var(--brand-border)",
              color: "var(--brand-gold)",
            }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </Link>
        </div>
      </div>
    </header>
  );
}
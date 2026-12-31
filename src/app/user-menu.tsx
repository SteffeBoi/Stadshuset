"use client";

import Link from "next/link";
import { useState } from "react";
import { SignOutButton } from "./sign-out-button";

export function UserMenu() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="user-menu">
      <button
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="Kontomeny"
        className="header-icon-button"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        <svg
          aria-hidden="true"
          fill="none"
          height="21"
          viewBox="0 0 24 24"
          width="21"
        >
          <circle
            cx="12"
            cy="8"
            r="3.25"
            stroke="currentColor"
            strokeWidth="1.7"
          />
          <path
            d="M5.5 20a6.5 6.5 0 0 1 13 0"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.7"
          />
        </svg>
      </button>
      {isOpen && (
        <div className="user-menu-panel">
          <Link href="/min-sida" onClick={() => setIsOpen(false)}>
            Min sida
          </Link>
          <SignOutButton className="user-menu-sign-out" />
        </div>
      )}
    </div>
  );
}

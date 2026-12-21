"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import styles from "./CaseDialog.module.css";

export function CaseDialog({ label, title, children }: { label: string; title: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [showContent, setShowContent] = useState(false);

  return (
    <div>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setShowContent(true);
          dialog.current?.showModal();
        }}
        className="flex w-full cursor-pointer items-center justify-between gap-4 border-y border-rule py-5 text-left text-sm font-medium text-ink transition-colors hover:text-accent focus-visible:outline-accent"
      >
        {label}
        <span aria-hidden className="text-xl leading-none text-accent">+</span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className={styles.dialog}
        onClose={() => setShowContent(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="flex max-h-[88dvh] flex-col">
          <header className="flex shrink-0 items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <h3 id={titleId} className="subheading">{title}</h3>
            <button
              type="button"
              aria-label="Close dialog"
              onClick={() => dialog.current?.close()}
              className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20 focus-visible:outline-accent"
            >
              <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 3l12 12M3 15 15 3" />
              </svg>
            </button>
          </header>
          {showContent && <div className="space-y-5 overflow-y-auto overscroll-contain px-4 pb-4 sm:px-6 sm:pb-6">{children}</div>}
        </div>
      </dialog>
    </div>
  );
}

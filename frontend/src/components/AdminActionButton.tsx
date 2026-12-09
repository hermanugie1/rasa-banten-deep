import type { ButtonHTMLAttributes, ReactNode } from "react";

type ActionIcon = "edit" | "delete" | "star" | "star-off" | "check" | "close" | "send" | "shield";

interface AdminActionButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  label: string;
  icon: ActionIcon;
  tone?: "default" | "danger" | "success" | "warning" | "info";
}

const paths: Record<ActionIcon, ReactNode> = {
  edit: <><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></>,
  delete: <><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></>,
  star: <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>,
  "star-off": <><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/><path d="m4 4 16 16"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  close: <path d="m18 6-12 12M6 6l12 12"/>,
  send: <><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></>,
  shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>,
};

const toneClasses = {
  default: "border-[#e8e1d8] text-[#66574d] hover:bg-[#f8f5f0]",
  danger: "border-red-100 text-red-600 hover:bg-red-50",
  success: "border-emerald-100 text-emerald-700 hover:bg-emerald-50",
  warning: "border-amber-100 text-amber-700 hover:bg-amber-50",
  info: "border-sky-100 text-sky-700 hover:bg-sky-50",
};

export function AdminActionButton({ label, icon, tone = "default", className = "", ...props }: AdminActionButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border bg-white transition duration-150 hover:-translate-y-px hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c49a54]/50 disabled:pointer-events-none disabled:opacity-40 ${toneClasses[tone]} ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {paths[icon]}
      </svg>
    </button>
  );
}

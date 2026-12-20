import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getAdminConfig } from "@/lib/admin/config";
import styles from "./admin.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Soulmarks Studio Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  if (!getAdminConfig()) notFound();
  return (
    <div className={styles.workspace}>
      <header className={styles.header}>
        <span className={styles.brand}>Soulmarks Tattoos</span>
        <a href="/">View website ↗</a>
      </header>
      {children}
    </div>
  );
}

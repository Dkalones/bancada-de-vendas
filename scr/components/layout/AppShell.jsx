import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, ScanBarcode } from "lucide-react";
import SidebarContent, { Brand } from "@/components/layout/SidebarContent";

export default function AppShell({ children }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col bg-sidebar lg:flex">
        <SidebarContent />
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-foreground/45 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-sidebar shadow-2xl">
            <SidebarContent onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/70 bg-background/85 px-4 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Abrir menu"
            className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-card text-foreground"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="rounded-xl bg-sidebar px-3 py-2">
            <Brand />
          </div>
          <Link
            to="/pdv"
            className="ml-auto inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-3.5 text-[13px] font-semibold text-accent-foreground"
          >
            <ScanBarcode className="h-4 w-4" />
            PDV
          </Link>
        </header>

        <main className="mx-auto w-full max-w-[1340px] px-4 pb-20 pt-6 sm:px-6 lg:px-10 lg:pt-10">
          {children}
        </main>
      </div>
    </div>
  );
}
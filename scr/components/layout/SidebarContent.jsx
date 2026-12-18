import { Link } from "@tanstack/react-router";
import { LogOut, UtensilsCrossed } from "lucide-react";
import { NAV_GROUPS } from "@/lib/nav";
import { useAuth } from "@/lib/AuthContext";
import { initials } from "@/lib/format";

export function Brand({ onClick }) {
  return (
    <Link to="/" onClick={onClick} className="flex items-center gap-3">
      <span className="grid h-10 w-10 place-items-center rounded-[13px] bg-accent text-accent-foreground shadow-[0_12px_26px_-12px_rgba(24,188,156,0.9)]">
        <UtensilsCrossed className="h-[18px] w-[18px]" strokeWidth={2} />
      </span>
      <span className="leading-none">
        <span className="block font-display text-[16px] font-semibold tracking-tight text-white">
          Balcão
        </span>
        <span className="mt-1.5 block text-[9.5px] font-bold uppercase tracking-[0.24em] text-sidebar-foreground/40">
          ponto de venda
        </span>
      </span>
    </Link>
  );
}

export default function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();

  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pb-7 pt-7">
        <Brand onClick={onNavigate} />
      </div>

      <nav className="no-scrollbar flex-1 space-y-7 overflow-y-auto px-4 pb-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-2 px-3 text-[9.5px] font-bold uppercase tracking-[0.24em] text-sidebar-foreground/35">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  activeOptions={{ exact: !!item.exact }}
                  activeProps={{ className: "bg-white/[0.09] text-white" }}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium text-sidebar-foreground/70 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  <item.icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.9} />
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3 rounded-xl bg-white/[0.04] px-3 py-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent/15 font-display text-[12px] font-semibold text-accent">
            {initials(user?.full_name || user?.username)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-semibold text-white">
              {user?.full_name || "Operador"}
            </p>
            <p className="truncate text-[10.5px] text-sidebar-foreground/45">{user?.username ? `@${user.username}` : ""}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sair"
            className="grid h-8 w-8 place-items-center rounded-lg text-sidebar-foreground/50 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

export default function ModuleCard({ to, label, description, icon: Icon }) {
  return (
    <Link to={to} className="surface surface-hover group flex flex-col gap-4 p-5">
      <div className="flex items-start justify-between">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-secondary text-primary transition-colors duration-300 group-hover:bg-accent group-hover:text-accent-foreground">
          <Icon className="h-5 w-5" strokeWidth={1.8} />
        </span>
        <ArrowUpRight className="h-4 w-4 text-muted-foreground/40 transition-colors group-hover:text-accent" />
      </div>
      <div>
        <p className="font-display text-[15px] font-semibold text-foreground">{label}</p>
        <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">{description}</p>
      </div>
    </Link>
  );
}
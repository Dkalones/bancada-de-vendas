const TONES = {
  teal: "bg-accent/12 text-accent",
  navy: "bg-primary/10 text-primary",
  blue: "bg-[#3498DB]/12 text-[#2b7fba]",
  amber: "bg-[#F39C12]/14 text-[#b9770e]",
};

export default function StatCard({ label, value, hint, icon: Icon, tone = "teal" }) {
  return (
    <div className="surface p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="ledger-head">{label}</p>
        {Icon && (
          <span className={`grid h-8 w-8 place-items-center rounded-lg ${TONES[tone] ?? TONES.teal}`}>
            <Icon className="h-4 w-4" strokeWidth={1.9} />
          </span>
        )}
      </div>
      <p className="num mt-3 text-[24px] leading-none text-foreground">{value}</p>
      {hint && <p className="mt-2 text-[11.5px] text-muted-foreground">{hint}</p>}
    </div>
  );
}
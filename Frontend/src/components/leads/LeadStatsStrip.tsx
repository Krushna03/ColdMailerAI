import { formatDateTime } from "./leadUtils";

interface LeadStatsStripProps {
  stats?: {
    emailsGenerated?: number;
    emailsSent?: number;
    pendingFollowUps?: number;
    lastActivityAt?: string | Date;
  };
}

export default function LeadStatsStrip({ stats }: LeadStatsStripProps) {
  const items = [
    { label: "Generated", value: stats?.emailsGenerated ?? 0, wide: false },
    { label: "Marked sent", value: stats?.emailsSent ?? 0, wide: false },
    { label: "Pending follow-ups", value: stats?.pendingFollowUps ?? 0, wide: false },
    {
      label: "Last activity",
      value: formatDateTime(stats?.lastActivityAt),
      wide: true,
    },
  ];

  return (
    <section className="grid grid-cols-2 divide-border/70 overflow-hidden rounded-xl border border-border bg-card shadow-elev-1 lg:grid-cols-4 lg:divide-x">
      {items.map((item, idx) => (
        <div
          key={item.label}
          className={`px-5 py-4 ${
            idx < 2 ? "border-b border-border/70 lg:border-b-0" : ""
          } ${idx % 2 === 0 ? "border-r border-border/70 lg:border-r-0" : ""}`}
        >
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {item.label}
          </p>
          <p
            className={`mt-1.5 font-semibold tracking-tight text-foreground ${
              item.wide
                ? "text-xs sm:text-[13px] font-sans"
                : "font-mono text-2xl leading-none tabular-nums"
            }`}
          >
            {item.value}
          </p>
        </div>
      ))}
    </section>
  );
}

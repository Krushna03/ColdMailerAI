const bone = "animate-pulse rounded-md bg-muted";

export default function LeadsTableSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-xl border border-border bg-card shadow-elev-1"
      aria-busy="true"
      aria-label="Loading contacts table"
    >
      <div className="flex items-center justify-between border-b border-border/70 bg-muted/35 px-4 py-3">
        <div className={`${bone} h-3.5 w-28`} />
        <div className={`${bone} h-3.5 w-20`} />
      </div>
      <div className="divide-y divide-border/60">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 px-4 py-3.5">
            <div className="flex items-center gap-3.5">
              <div className={`${bone} h-4 w-4 rounded`} />
              <div className={`${bone} h-8 w-8 rounded-full`} />
              <div className="space-y-1.5">
                <div className={`${bone} h-3.5 w-32 sm:w-44`} />
                <div className={`${bone} h-3 w-24 sm:w-36`} />
              </div>
            </div>
            <div className="hidden items-center gap-6 sm:flex">
              <div className={`${bone} h-5 w-20 rounded-full`} />
              <div className={`${bone} h-3.5 w-16`} />
              <div className={`${bone} h-3.5 w-24`} />
            </div>
            <div className={`${bone} h-7 w-7`} />
          </div>
        ))}
      </div>
    </div>
  );
}

const bone = "animate-pulse rounded-md bg-muted";

export default function LeadDetailSkeleton() {
  return (
    <div
      className="min-h-full bg-background font-sans"
      aria-busy="true"
      aria-label="Loading contact details"
    >
      {/* Sticky PageHeader Skeleton */}
      <div className="sticky top-0 z-20 flex h-[50px] w-full items-center gap-2.5 border-b border-border bg-card px-3 sm:px-4 lg:px-6">
        <div className={`${bone} h-7 w-7`} />
        <span className="h-4 w-px bg-border" />
        <div className={`${bone} h-4 w-32`} />
      </div>

      <div className="w-full space-y-5 px-3 pb-12 pt-5 sm:px-4 lg:px-6">
        {/* Identity Summary Card Skeleton */}
        <section className="flex flex-col gap-4 rounded-xl border border-border bg-card px-5 py-4 shadow-elev-1 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3.5">
            <div className={`${bone} h-11 w-11 shrink-0 rounded-full`} />
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <div className={`${bone} h-5 w-44`} />
                <div className={`${bone} h-5 w-20 rounded-full`} />
              </div>
              <div className={`${bone} h-3.5 w-64`} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className={`${bone} h-8 w-28`} />
            <div className={`${bone} h-8 w-32`} />
            <div className={`${bone} h-8 w-32`} />
            <div className={`${bone} h-8 w-32`} />
          </div>
        </section>

        {/* Unified Horizontal Stats Strip Skeleton */}
        <section className="grid grid-cols-2 divide-border/70 overflow-hidden rounded-xl border border-border bg-card shadow-elev-1 lg:grid-cols-4 lg:divide-x">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className={`px-5 py-4 ${
                i < 2 ? "border-b border-border/70 lg:border-b-0" : ""
              } ${i % 2 === 0 ? "border-r border-border/70 lg:border-r-0" : ""}`}
            >
              <div className={`${bone} h-3 w-24`} />
              <div className={`${bone} mt-2.5 h-6 w-16`} />
            </div>
          ))}
        </section>

        {/* Email Verification Card Skeleton */}
        <section className="rounded-xl border border-border bg-card p-5 shadow-elev-1 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className={`${bone} h-9 w-9 rounded-lg`} />
              <div className="space-y-1.5">
                <div className={`${bone} h-4 w-48`} />
                <div className={`${bone} h-3 w-64`} />
              </div>
            </div>
            <div className={`${bone} h-8 w-28`} />
          </div>
          <div className="grid gap-4 border-t border-border/70 pt-4 sm:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="space-y-1.5">
                <div className={`${bone} h-3 w-20`} />
                <div className={`${bone} h-4 w-28`} />
              </div>
            ))}
          </div>
        </section>

        {/* Profile Form Card Skeleton */}
        <section className="rounded-xl border border-border bg-card p-5 shadow-elev-1 space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5">
              <div className={`${bone} h-5 w-32`} />
              <div className={`${bone} h-3 w-52`} />
            </div>
            <div className={`${bone} h-8 w-24`} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="space-y-2">
                <div className={`${bone} h-3.5 w-24`} />
                <div className={`${bone} h-9 w-full`} />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

const bone = "animate-pulse rounded-md bg-muted";

function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-elev-1">
      <div className="flex items-center justify-between border-b border-border/70 bg-muted/35 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className={`${bone} h-5 w-16 rounded-full`} />
          <div className={`${bone} h-3 w-20`} />
        </div>
        <div className="flex items-center gap-1.5">
          <div className={`${bone} h-7 w-7 rounded-full`} />
          <div className={`${bone} h-7 w-7 rounded-full`} />
        </div>
      </div>
      <div className="space-y-4 px-4 py-4">
        <div className="space-y-1.5">
          <div className={`${bone} h-3 w-14`} />
          <div className={`${bone} h-9 w-full rounded-md`} />
        </div>
        <div className="space-y-1.5">
          <div className={`${bone} h-3 w-10`} />
          <div className="space-y-2.5 rounded-lg border border-border/70 bg-muted/25 p-3.5">
            <div className={`${bone} h-3 w-full`} />
            <div className={`${bone} h-3 w-[92%]`} />
            <div className={`${bone} h-3 w-[88%]`} />
            <div className={`${bone} h-3 w-[95%]`} />
            <div className={`${bone} h-3 w-[70%]`} />
            <div className={`${bone} h-3 w-full`} />
            <div className={`${bone} h-3 w-[85%]`} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EmailHistorySkeleton() {
  return (
    <div className="w-full" aria-busy="true" aria-label="Loading email history">
      {/* Mobile prompt bubble */}
      <div className="mb-4 flex items-start gap-2.5 lg:hidden">
        <div className={`${bone} h-8 w-8 shrink-0 rounded-full`} />
        <div className="flex-1 space-y-2 rounded-xl rounded-tl-sm border border-border bg-card px-3.5 py-3 shadow-elev-1">
          <div className={`${bone} h-3.5 w-[90%]`} />
          <div className={`${bone} h-3.5 w-[70%]`} />
        </div>
      </div>

      <div className="w-full lg:mt-4 lg:flex">
        <div className="z-0 flex flex-col lg:mr-6 lg:w-[65%]">
          <div className="space-y-4 pb-28 lg:space-y-5 lg:pb-4">
            <CardSkeleton />
            <div className="hidden sm:block">
              <CardSkeleton />
            </div>
          </div>
        </div>

        {/* Desktop side panel */}
        <div className="sticky bottom-2 hidden lg:block lg:w-[35%]">
          <div className={`${bone} mb-4 h-8 w-32 rounded-full`} />
          <div className="mb-4 space-y-2 rounded-xl border border-border bg-card p-4 shadow-elev-1">
            <div className={`${bone} h-3.5 w-full`} />
            <div className={`${bone} h-3.5 w-[85%]`} />
            <div className={`${bone} h-3.5 w-[60%]`} />
          </div>
          <div className="flex min-h-[150px] flex-col rounded-xl border border-border bg-card p-3 shadow-elev-1">
            <div className="flex-1 space-y-2 px-1 pt-1">
              <div className={`${bone} h-3 w-[80%]`} />
              <div className={`${bone} h-3 w-[55%]`} />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <div className={`${bone} h-8 w-8 rounded-full`} />
              <div className={`${bone} h-8 w-8 rounded-full`} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

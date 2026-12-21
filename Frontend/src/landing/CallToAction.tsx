import { ArrowRight } from "lucide-react";
import { NavLink } from "react-router-dom";

export default function CallToAction() {
  return (
    <section className="w-full py-20 sm:py-24 bg-surface-950 text-white border-t border-white/10">
      <div className="mx-auto max-w-[1280px] px-6 sm:px-10 lg:px-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        <div className="max-w-2xl">
          <h2 className="text-3xl sm:text-5xl font-medium tracking-[-0.03em] leading-[1.08] text-white">
            Ready to automate your outbound pipeline?
          </h2>
          <p className="mt-4 text-sm sm:text-base text-gray-400 max-w-xl">
            Start free with AI email generation, CSV lead imports, multi-step sequences, and unified AI reply triage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <NavLink
            to="/sign-up"
            className="lt-btn-press inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand hover:bg-brand-400 text-white font-medium px-6 text-sm transition-colors"
          >
            Start Free Workspace <ArrowRight className="h-4 w-4" />
          </NavLink>
          <NavLink
            to="/generate-email"
            className="lt-btn-press inline-flex min-h-[44px] items-center rounded-full border border-white/15 bg-surface-900 hover:bg-white/5 text-white font-medium px-6 text-sm transition-colors"
          >
            Try AI Generator
          </NavLink>
        </div>
      </div>
    </section>
  );
}

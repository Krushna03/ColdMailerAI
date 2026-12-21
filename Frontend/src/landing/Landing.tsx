import { useState } from "react";
import { NavLink, Navigate } from "react-router-dom";
import { Link as ScrollLink, Element } from "react-scroll";
import { useSelector } from "react-redux";
import {
  ArrowRight,
  CheckCircle2,
  Inbox,
  Layers,
  Mail,
  Menu,
  PauseCircle,
  Send,
  Sparkles,
  User,
  Users,
  Workflow,
  X,
} from "lucide-react";
import Faq from "./Faq";
import FaqVisual from "./FaqVisual";
import Contact from "./Contact";
import Footer from "./Footer";
import CallToAction from "./CallToAction";
import PricingSection from "./Pricing";
import MarqueeTestimonials from "./Testimonials";
import PlatformShowcase from "./PlatformShowcase";
import PlatformDetails from "./PlatformDetails";
import WordHighlightStatement from "./WordHighlightStatement";
import MouseSpotlight from "./MouseSpotlight";
import Seo from "../components/common/Seo";
import { MovingDots } from "../components/common/MovingDots";
import { Toaster } from "../components/ui/toaster";
import { navigationLinks, features, workflowSteps, Feature } from "../data/landingData";
import { RootState } from "../context/store";
import { useUserCount } from "../hooks/useUser";

const featureIconMap: Record<Feature["iconName"], typeof Sparkles> = {
  sparkles: Sparkles,
  users: Users,
  layers: Layers,
  workflow: Workflow,
  mail: Mail,
  inbox: Inbox,
};

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAuthenticated = useSelector((state: RootState) => state.auth.status);
  const token = !isAuthenticated;

  const { data: userCount } = useUserCount();

  if (!token) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="landing-taste min-h-screen bg-surface-950 text-white selection:bg-brand/40 selection:text-white">
      <Seo
        title="AI Cold Email & Outreach Automation Platform"
        description="Write personalized cold emails, import leads, automate follow-up sequences, and manage AI-classified replies in one workspace."
        path="/"
      />
      <Toaster />
      <MouseSpotlight />

      {/* Fixed Obsidian Navigation */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-surface-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] px-4 sm:px-10 lg:px-12 h-16">
          <NavLink to="/" className="flex items-center gap-2 lg:justify-self-start">
            <img
              src="/white-logo.png"
              alt="ColdMailerAI logo"
              className="h-7 w-7 rounded"
            />
            <span className="font-semibold tracking-tight text-white text-base sm:text-lg">
              ColdMailerAI
            </span>
          </NavLink>

          <nav className="hidden lg:flex lg:justify-self-center items-center gap-6">
            <NavLink
              to="/community"
              className="text-sm font-medium text-gray-300 hover:text-white transition-colors"
            >
              Community
            </NavLink>
            {navigationLinks.map((item) => (
              <ScrollLink
                key={item.target}
                to={item.target}
                smooth={true}
                duration={500}
                offset={item.offset}
                spy={true}
                className="cursor-pointer text-sm font-medium text-gray-300 hover:text-white transition-colors"
                activeClass="text-brand-300"
              >
                {item.label}
              </ScrollLink>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 lg:justify-self-end">
            {/* <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-surface-900 px-3 py-1.5 text-xs font-mono text-gray-200">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>{userCount ? userCount : "300+"}</span>
              <User className="h-3.5 w-3.5 text-gray-400" />
            </div> */}

            <NavLink
              to="/sign-in"
              className="hidden sm:inline-flex min-h-[40px] items-center rounded-full border border-white/15 bg-surface-900 hover:bg-white/5 px-4 text-sm font-medium text-gray-200 hover:text-white transition-colors"
            >
              Sign in
            </NavLink>

            <NavLink
              to="/sign-up"
              className="lt-btn-press inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 rounded-full bg-brand hover:bg-brand-400 px-3.5 sm:px-5 text-xs sm:text-sm font-medium text-white"
            >
              Start free <ArrowRight className="h-3.5 w-3.5" />
            </NavLink>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-surface-900 text-gray-200"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-white/10 bg-surface-900 px-6 py-4 lg:hidden">
            <div className="flex flex-col gap-1">
              <NavLink
                to="/community"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-gray-200 hover:bg-white/5"
              >
                Community
              </NavLink>
              {navigationLinks.map((item) => (
                <ScrollLink
                  key={`mob-${item.target}`}
                  to={item.target}
                  smooth={true}
                  duration={500}
                  offset={item.offset}
                  onClick={() => setMobileMenuOpen(false)}
                  className="cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium text-gray-200 hover:bg-white/5"
                >
                  {item.label}
                </ScrollLink>
              ))}
              <NavLink
                to="/sign-in"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-brand-300 hover:bg-white/5"
              >
                Sign in
              </NavLink>
            </div>
          </div>
        )}
      </header>

      {/* Centred Hero — 100svh First Screen */}
      <Element
        name="home"
        id="home"
        className="relative min-h-[100svh] lg:h-[100svh] lg:min-h-[700px] lg:max-h-[980px] overflow-hidden pt-16 flex flex-col justify-between bg-surface-950 landing-grid-bg"
      >
        <div className="hidden sm:block pointer-events-none">
          <MovingDots contained />
        </div>
        <div className="pointer-events-none absolute -top-24 left-1/4 w-[480px] h-[320px] rounded-full bg-brand opacity-20 blur-[120px] animate-pulse-glow" />

        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 sm:px-10 lg:px-12 pt-8 sm:pt-14 md:pt-24 text-center animate-fade-up">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-surface-900/90 px-3 sm:px-3.5 py-1 text-[11px] sm:text-xs font-medium text-gray-300 mb-4 sm:mb-5">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-300" />
            <span>Free forever starter plan · {userCount ? userCount : "300+"} active senders</span>
          </div>

          <h1 className="mx-auto max-w-4xl text-[32px] sm:text-6xl lg:text-[68px] font-medium tracking-[-0.02em] text-white leading-[1.06] sm:leading-[1.04] [text-wrap:balance]">
            AI cold email automation for outbound teams
          </h1>

          <p className="mx-auto mt-3.5 sm:mt-4 max-w-xl text-sm sm:text-base md:text-lg text-gray-300 leading-relaxed">
            Import leads, batch generate personalized drafts, send from your own mailbox, and pause automatically on reply.
          </p>

          <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
            <NavLink
              to="/sign-up"
              className="lt-btn-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-brand hover:bg-brand-400 px-6 text-sm font-medium text-white"
            >
              Start free workspace <ArrowRight className="h-4 w-4" />
            </NavLink>
            <NavLink
              to="/generate-email"
              className="lt-btn-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-white/15 bg-surface-900/90 hover:bg-white/5 px-6 text-sm font-medium text-gray-200"
            >
              <Sparkles className="h-4 w-4 text-brand-300" /> Try AI generator
            </NavLink>
          </div>
        </div>

        {/* App Window Rising From Lit Frame (Fades Cleanly at Bottom of First Screen) */}
        <div
          className="relative z-10 mx-auto w-full max-w-[1280px] px-4 sm:px-10 lg:px-12 mt-6 sm:mt-8 flex-1 overflow-hidden animate-fade-up"
          style={{
            animationDelay: "120ms",
            maskImage: "linear-gradient(to bottom, black 76%, transparent 100%)",
            WebkitMaskImage: "linear-gradient(to bottom, black 76%, transparent 100%)",
          }}
        >
          <div className="rounded-t-2xl border border-b-0 border-white/10 bg-surface-900/80 p-3 sm:p-5 h-full">
            <div className="mx-auto max-w-4xl rounded-t-xl border border-b-0 border-white/15 bg-surface-950 overflow-hidden h-full">
              <div className="flex items-center justify-between border-b border-white/10 bg-surface-900 px-4 py-2.5">
                <span className="font-mono text-[11px] text-gray-400">
                  Q2 Founder Outreach · alex@acme.io (Gmail)
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                  <PauseCircle className="h-3 w-3" /> Auto-Pause Active
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] divide-y md:divide-y-0 md:divide-x divide-white/5">
                <div className="hidden md:block p-4 space-y-2.5 text-left">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-gray-400">
                    Active Leads (42)
                  </p>
                  {[
                    { name: "Maya Lin", company: "Linearly", status: "Replied" },
                    { name: "Devon Brooks", company: "Stackflow", status: "Step 2" },
                    { name: "Priya Nair", company: "CloudGrid", status: "Draft Ready" },
                  ].map((lead, idx) => (
                    <div
                      key={lead.name}
                      className={`rounded-lg border p-2.5 text-xs ${
                        idx === 0
                          ? "border-brand/40 bg-surface-900"
                          : "border-white/5 bg-surface-900/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-white">{lead.name}</span>
                        <span className="font-mono text-[10px] text-brand-300">{lead.status}</span>
                      </div>
                      <p className="text-[11px] text-gray-400 mt-0.5">{lead.company}</p>
                    </div>
                  ))}
                </div>

                <div className="p-4 sm:p-5 text-left space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-medium text-white">Maya Lin</span>
                      <span className="font-mono text-[11px] text-gray-400">maya@linearly.io</span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" /> Verified MX
                    </span>
                  </div>

                  <div className="rounded-lg border border-white/10 bg-surface-900 p-3.5 text-xs space-y-1.5">
                    <p className="font-medium text-white">
                      Subject: Quick idea for Linearly&apos;s Q2 outbound
                    </p>
                    <p className="text-gray-300 leading-relaxed">
                      Hi Maya, noticed Linearly just expanded into mid-market sales. We built an AI sequence workflow that personalizes from your lead list and pauses automatically the moment a prospect replies.
                    </p>
                  </div>

                  <div className="hidden sm:flex items-center justify-between pt-1">
                    <span className="font-mono text-[11px] text-gray-400">
                      Sequence Step 1 · 100% personalized
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-[11px] font-medium text-white">
                      <Send className="h-3 w-3" /> Send &amp; Enroll
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Element>

      {/* Interactive Admin Workspace */}
      <Element name="platform" id="platform" className="py-14 sm:py-20 lg:py-24 bg-surface-950 border-t border-white/10">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-10 lg:px-12">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-4xl font-medium tracking-[-0.03em] text-white">
              Inside the ColdMailerAI workspace
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-gray-400">
              Switch between the AI studio, contacts CRM, campaign sequences, and unified AI inbox.
            </p>
          </div>

          <PlatformShowcase />
        </div>
      </Element>

      {/* Word-Highlight Scroll Statement */}
      <WordHighlightStatement />

      {/* Unified Features & 4-Step Pipeline */}
      <Element name="features" id="features" className="py-14 sm:py-20 lg:py-24 bg-surface-950 border-t border-white/10">
        <section className="mx-auto max-w-[1280px] px-4 sm:px-10 lg:px-12">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-4xl font-medium tracking-[-0.03em] text-white">
              Everything in one outreach admin
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-gray-400">
              From CSV lead import to AI reply triage, built in one connected system.
            </p>
          </div>

          {/* 4-Step Sequence Strip */}
          <div className="mb-8 grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {workflowSteps.map((item) => (
              <div
                key={item.step}
                className="lt-card-lift group flex items-center gap-3 rounded-xl border border-white/10 bg-surface-900 px-4 py-3.5"
              >
                <span className="font-mono text-xs font-medium text-brand-300 shrink-0 transition-transform duration-200 group-hover:scale-110">
                  {item.step}
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-white truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-gray-400 truncate">{item.subtitle}</p>
                </div>
              </div>
            ))}
          </div>

          {/* 6-Card Capabilities Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((feature) => {
              const Icon = featureIconMap[feature.iconName];
              return (
                <article
                  key={feature.title}
                  className="lt-card-lift group h-full rounded-xl border border-white/10 bg-surface-900 p-6"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-surface-950 text-brand-300 shrink-0 transition-colors group-hover:border-brand/50 group-hover:bg-brand/10">
                      <Icon className="h-4 w-4" />
                    </span>
                    <h3 className="text-base font-medium text-white">{feature.title}</h3>
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-gray-400">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      </Element>

      {/* Deep-Dive & Use Cases */}
      <PlatformDetails />

      {/* Pricing */}
      <Element name="pricing" id="pricing" className="bg-surface-900 border-t border-white/10">
        <PricingSection />
      </Element>

      {/* Testimonials */}
      <div id="testimonials" className="py-14 sm:py-20 lg:py-24 bg-surface-950 border-t border-white/10">
        <MarqueeTestimonials />
      </div>

      {/* FAQs */}
      <Element name="faqs" id="faqs" className="py-14 sm:py-20 lg:py-24 bg-surface-950 border-t border-white/10">
        <section className="w-full max-w-[1280px] mx-auto px-4 sm:px-10 lg:px-12">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-4xl font-medium tracking-[-0.03em] text-white">
              Frequently asked questions
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-gray-400">
              Answers on AI drafts, CSV imports, auto-pausing sequences, and mailbox connections.
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.9fr] gap-8 lg:gap-10 items-stretch">
            <Faq />
            <FaqVisual />
          </div>
        </section>
      </Element>

      {/* Contact */}
      <Element name="contact" id="contact" className="py-14 sm:py-20 lg:py-24 bg-surface-950 border-t border-white/10">
        <section className="w-full max-w-[1280px] mx-auto px-4 sm:px-10 lg:px-12">
          <Contact />
        </section>
      </Element>

      {/* Closing + Footer */}
      <CallToAction />
      <Footer />
    </div>
  );
}

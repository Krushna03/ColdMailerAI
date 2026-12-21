import { NavLink } from "react-router-dom";
import { Github, Linkedin, Twitter } from "lucide-react";

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-surface-950 text-white border-t border-white/10">
      <div className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-[520px] h-[180px] rounded-full bg-brand opacity-15 blur-[120px]" />

      <div className="relative z-10 mx-auto max-w-[1280px] px-6 sm:px-10 lg:px-12 pt-28 pb-10">
        {/* Single Main Section: Brand Left + Link Columns Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-10">
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center gap-2.5">
              <img src="/white-logo.png" alt="ColdMailerAI logo" className="h-7 w-7 rounded" />
              <span className="text-xl font-semibold tracking-tight text-white">ColdMailerAI</span>
            </div>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed max-w-sm">
              AI-powered cold email generation, lead CRM, auto-pausing sequences, and unified reply triage.
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8 text-sm">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-4">
                Platform
              </h3>
              <ul className="space-y-2.5 text-gray-300">
                <li>
                  <a href="#platform" className="hover:text-white transition-colors">
                    Workspace
                  </a>
                </li>
                <li>
                  <a href="#features" className="hover:text-white transition-colors">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#pricing" className="hover:text-white transition-colors">
                    Pricing
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-4">
                Explore
              </h3>
              <ul className="space-y-2.5 text-gray-300">
                <li>
                  <a href="#testimonials" className="hover:text-white transition-colors">
                    Testimonials
                  </a>
                </li>
                <li>
                  <a href="#faqs" className="hover:text-white transition-colors">
                    FAQs
                  </a>
                </li>
                <li>
                  <a href="#contact" className="hover:text-white transition-colors">
                    Contact
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-4">
                Product
              </h3>
              <ul className="space-y-2.5 text-gray-300">
                <li>
                  <NavLink to="/generate-email" className="hover:text-white transition-colors">
                    AI Generator
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/community" className="hover:text-white transition-colors">
                    Community
                  </NavLink>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-4">
                Account
              </h3>
              <ul className="space-y-2.5 text-gray-300">
                <li>
                  <NavLink to="/sign-in" className="hover:text-white transition-colors">
                    Sign in
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/sign-up" className="hover:text-white transition-colors">
                    Create account
                  </NavLink>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Legal & Social Bar */}
        <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-400">
            <span>&copy; {new Date().getFullYear()} ColdMailerAI. All rights reserved.</span>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href="https://www.linkedin.com/in/krushna-sakhare/"
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 bg-surface-900 border border-white/10 rounded-full flex items-center justify-center text-gray-300 hover:text-white hover:border-brand-300/50 transition-colors"
            >
              <Linkedin size={15} />
              <span className="sr-only">LinkedIn</span>
            </a>
            <a
              href="https://github.com/Krushna03/ColdMailer.Ai"
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 bg-surface-900 border border-white/10 rounded-full flex items-center justify-center text-gray-300 hover:text-white hover:border-brand-300/50 transition-colors"
            >
              <Github size={15} />
              <span className="sr-only">GitHub</span>
            </a>
            <a
              href="https://x.com/sakhare_kr9294"
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 bg-surface-900 border border-white/10 rounded-full flex items-center justify-center text-gray-300 hover:text-white hover:border-brand-300/50 transition-colors"
            >
              <Twitter size={15} />
              <span className="sr-only">Twitter</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

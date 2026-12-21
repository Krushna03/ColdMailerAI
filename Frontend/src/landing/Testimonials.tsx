import { useState } from "react";
import TestimonialCard from "../components/common/TestimonialCard";
import { testimonialCardsData } from "../data/testimonialData";

export default function MarqueeTestimonials() {
  const [hoveredColumn, setHoveredColumn] = useState<number | null>(null);

  const animationDurations = [30, 40, 50]; // seconds

  return (
    <>
      <style>{`
        @keyframes marqueeScrollVertical {
          0% { transform: translateY(0%); }
          100% { transform: translateY(-50%); }
        }
        .marquee-inner {
          animation: marqueeScrollVertical linear infinite;
        }
        .marquee-paused {
          animation-play-state: paused;
        }
      `}</style>

      <section className="w-full max-w-[1280px] mx-auto px-4 sm:px-10 lg:px-12">
        <div className="max-w-2xl mb-8 sm:mb-10">
          <h2 className="text-2xl sm:text-4xl text-white font-medium tracking-[-0.03em] mb-3">
            Trusted by founders &amp; outbound teams
          </h2>
          <p className="text-sm sm:text-base text-gray-400">
            Real feedback from early users running outreach with ColdMailerAI.
          </p>
        </div>

        <div className="flex gap-6 justify-center items-start">
          {[0, 1, 2].map((colIndex) => (
            <div
              key={colIndex}
              className={`marquee-column flex-1 overflow-hidden relative h-[440px] sm:h-[640px] rounded-xl ${colIndex === 1 ? "hidden sm:block" : ""} ${colIndex === 2 ? "hidden md:block" : ""}`}
              onMouseEnter={() => setHoveredColumn(colIndex)}
              onMouseLeave={() => setHoveredColumn(null)}
            >
              <div className="absolute top-0 left-0 w-full h-16 z-10 bg-gradient-to-b from-surface-950 to-transparent pointer-events-none" />

              <div
                className={`marquee-inner ${
                  hoveredColumn === colIndex ? "marquee-paused" : ""
                } flex flex-col min-h-[200%] pt-6 pb-5 gap-4`}
                style={{
                  animationDuration: `${animationDurations[colIndex]}s`,
                }}
              >
                {[...testimonialCardsData, ...testimonialCardsData].map((card, index) => (
                  <TestimonialCard key={index} card={card} />
                ))}
              </div>

              <div className="absolute bottom-0 left-0 w-full h-16 z-10 bg-gradient-to-t from-surface-950 to-transparent pointer-events-none" />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

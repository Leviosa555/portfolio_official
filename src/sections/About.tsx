import React, { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export const About: React.FC = () => {
  const root = useRef<HTMLElement>(null);

  const headingSegments = [
    { text: "I am Mohammed Junaid Betgeri, ", className: "text-[#E1E0CC] font-normal" },
    { text: "a Computer Science & IT specialist. ", className: "italic font-serif text-primary" },
    { text: "I have skills in full-stack web engineering, data analysis, cybersecurity, and artificial intelligence.", className: "text-[#E1E0CC] font-normal" }
  ];

  const paragraphText = "I design and develop modern software solutions, building full-stack web applications, leveraging Python for data-driven development, and exploring cybersecurity practices. I enjoy creating scalable software that balances performance, security, and user experience.";

  // Split by word (preserving trailing spaces) for 5x fewer animated DOM nodes with identical glow-in feel
  const headingWords = headingSegments.flatMap((seg) =>
    seg.text.split(/(\s+)/).filter(Boolean).map((token) => ({
      token,
      className: seg.className,
    }))
  );

  const paragraphWords = paragraphText.split(/(\s+)/).filter(Boolean);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;

    const ctx = gsap.context(() => {
      const frame = el.querySelector<HTMLElement>("[data-frame]");
      const caption = el.querySelector<HTMLElement>("[data-caption]");
      const kicker = el.querySelector<HTMLElement>("[data-kicker]");
      const centerLabel = el.querySelector<HTMLElement>("[data-center-label]");
      const titleWords = el.querySelectorAll(".about-title-word");
      const bodyWords = el.querySelectorAll(".about-body-word");

      if (!frame) return;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: () => `+=${window.innerHeight * 1.8}`,
          pin: true,
          scrub: true,
          anticipatePin: 1,
        },
      });

      // GPU-composited clip-path expansion (zero layout/reflow vs width/height animation)
      tl.fromTo(
        frame,
        { clipPath: "inset(20% 27.5% round 2rem)" },
        { clipPath: "inset(0% 0% round 0rem)", ease: "power2.inOut" },
        0,
      );

      // Fade out centered "About me" label during card expansion
      if (centerLabel) {
        tl.to(centerLabel, { scale: 1.3, opacity: 0, ease: "power2.in", force3D: true }, 0);
      }

      // Fade out top kicker
      if (kicker) tl.to(kicker, { yPercent: -140, opacity: 0, ease: "power2.in", force3D: true }, 0.1);

      // Fade in text caption container
      if (caption) {
        tl.fromTo(
          caption,
          { yPercent: 24, opacity: 0, force3D: true },
          { yPercent: 0, opacity: 1, ease: "power2.out", force3D: true },
          0.42,
        );
      }

      // Title word glow-in reveal
      if (titleWords.length > 0) {
        tl.to(
          titleWords,
          { opacity: 1, stagger: 0.014, ease: "none" },
          0.48,
        );
      }

      // Bio paragraph word glow-in reveal
      if (bodyWords.length > 0) {
        tl.to(
          bodyWords,
          { opacity: 1, stagger: 0.012, ease: "none" },
          0.74,
        );
      }
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={root}
      id="about"
      className="relative h-screen w-full overflow-hidden bg-black"
      aria-label="About me"
    >
      <div className="absolute inset-0 grid-bg opacity-20" aria-hidden />

      <div
        data-kicker
        className="absolute left-1/2 top-[12%] z-20 -translate-x-1/2 text-[10px] uppercase tracking-[0.5em] text-primary select-none font-bold will-change-transform"
      >
        // engineering with craft, driven by curiosity
      </div>

      <div className="relative flex h-full w-full items-center justify-center">
        <div
          data-frame
          className="relative w-full h-full overflow-hidden bg-[#101010] border border-white/5 shadow-2xl flex items-center justify-center"
          style={{
            clipPath: "inset(20% 27.5% round 2rem)",
            willChange: "clip-path",
            transform: "translateZ(0)",
          }}
        >
          {/* Decorative corner highlights */}
          <div className="absolute top-0 left-0 w-24 h-24 bg-gradient-to-br from-primary/5 to-transparent rounded-tl-[2rem] pointer-events-none" />
          <div className="absolute bottom-0 right-0 w-24 h-24 bg-gradient-to-tl from-primary/5 to-transparent rounded-br-[2rem] pointer-events-none" />

          {/* Centered label inside the initial small card frame */}
          <div
            data-center-label
            className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-10 will-change-transform"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-[10px] uppercase tracking-[0.35em] text-primary font-bold shadow-lg">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              About me
            </div>
          </div>

          {/* Content layer that reveals after expansion */}
          <div
            data-caption
            className="absolute inset-0 px-6 sm:px-12 py-16 sm:py-24 md:py-28 flex flex-col items-center justify-center text-center opacity-0 select-none will-change-transform"
          >
            {/* Small sub-label */}
            <span className="text-primary text-[10px] sm:text-xs tracking-[0.3em] uppercase font-bold block mb-6">
              About me
            </span>

            {/* Cinematic Staggered Title with Scroll-linked word glow reveal */}
            <h2 className="mx-auto max-w-4xl text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl leading-tight tracking-tight text-center">
              {headingWords.map((item, index) => (
                <span
                  key={`h-${index}`}
                  className={item.token.trim() ? `about-title-word opacity-[0.2] ${item.className}` : item.className}
                >
                  {item.token}
                </span>
              ))}
            </h2>

            {/* Biography Paragraph with Scroll-linked word glow reveal */}
            <div className="max-w-2xl mx-auto mt-8 sm:mt-12">
              <p
                className="text-xs sm:text-sm md:text-base leading-relaxed tracking-wide text-center font-light text-foreground/80"
              >
                {paragraphWords.map((token, index) => (
                  <span
                    key={index}
                    className={token.trim() ? "about-body-word opacity-[0.2]" : undefined}
                  >
                    {token}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function RevealSection({
  id,
  as = "section",
  className,
  delayMs = 0,
  children,
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(
    () => typeof IntersectionObserver === "undefined" || prefersReducedMotion(),
  );

  useEffect(() => {
    if (visible) {
      return undefined;
    }

    const node = ref.current;
    if (!node) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.06, rootMargin: "0px 0px -24px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  const Component = as;

  return (
    <Component
      ref={ref}
      id={id}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={cn(
        "relative z-0 scroll-mt-24 transition-[opacity,transform] duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[transform,opacity]",
        visible
          ? "translate-y-0 scale-100 opacity-100"
          : "translate-y-6 scale-[0.985] opacity-0",
        className,
      )}
    >
      {children}
    </Component>
  );
}

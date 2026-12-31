import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

export function ThemeToggle({
  theme,
  onToggle,
  showLabel = false,
  labelVariant = "state",
  className,
}) {
  const isDark = theme === "dark";
  const ariaLabel = isDark ? "Switch to light mode" : "Switch to dark mode";
  const textLabel =
    labelVariant === "short"
      ? isDark
        ? "Dark"
        : "Light"
      : isDark
        ? "Dark mode"
        : "Light mode";

  return (
    <button
      type="button"
      onClick={onToggle}
      data-theme={theme}
      aria-label={ariaLabel}
      aria-pressed={isDark}
      title={ariaLabel}
      className={cn(
        "theme-switch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        !showLabel && "pr-[5px]",
        className,
      )}
    >
      <span className="theme-switch-track" aria-hidden="true">
        <span className="theme-switch-thumb">
          <Sun
            strokeWidth={1.75}
            className={cn(
              "theme-switch-icon",
              isDark
                ? "rotate-90 scale-0 opacity-0"
                : "rotate-0 scale-100 opacity-100",
            )}
          />
          <Moon
            strokeWidth={1.75}
            className={cn(
              "theme-switch-icon",
              isDark
                ? "rotate-0 scale-100 opacity-100"
                : "-rotate-90 scale-0 opacity-0",
            )}
          />
        </span>
      </span>
      {showLabel && (
        <span className="min-w-[34px] text-left transition-opacity duration-300">
          {textLabel}
        </span>
      )}
    </button>
  );
}

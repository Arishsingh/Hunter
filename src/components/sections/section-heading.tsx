import { cn } from "@/lib/utils";
import { Reveal } from "@/components/reveal";

export function SectionHeading({
  eyebrow,
  title,
  children,
  className,
  align = "center",
}: {
  eyebrow: string;
  title: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  align?: "center" | "left";
}) {
  return (
    <Reveal className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      <span className="inline-flex rounded-full bg-zinc-100 px-5 py-1.5 text-[11px] font-medium tracking-[0.18em] text-zinc-500 uppercase">
        {eyebrow}
      </span>
      <h2 className="mt-5 text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.035em] text-balance text-zinc-950">
        {title}
      </h2>
      {children && <p className="mt-4 text-[15px] leading-relaxed text-pretty text-zinc-500">{children}</p>}
    </Reveal>
  );
}

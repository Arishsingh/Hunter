import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { Reveal } from "@/components/reveal";

export function Cta() {
  return (
    <section id="cta" className="scroll-mt-24 px-2 sm:px-3">
      <div className="relative isolate overflow-hidden rounded-[28px] px-6 py-32 text-center">
        <Image
          src="/images/hero-sky.jpg"
          alt=""
          fill
          sizes="100vw"
          className="-z-10 object-cover object-[50%_85%]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-blue-700/10 via-transparent to-white/40" />
        <Reveal className="relative mx-auto max-w-2xl">
          <h2 className="text-[clamp(2.2rem,5vw,3.8rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-balance text-white [text-shadow:0_2px_30px_rgba(20,60,140,0.25)]">
            Hunt with a clear conscience.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-[15px] text-white/85">
            Ten minutes to your first application you can stand behind.
          </p>
          <div className="mt-8 flex justify-center gap-2.5">
            <a href="#what" className="group inline-flex h-11 items-center gap-1.5 rounded-xl bg-zinc-950 px-5 text-sm font-medium text-white shadow-lg shadow-black/20 hover:bg-zinc-800">
              Start hunting <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </a>
            <a href="#steps" className="inline-flex h-11 items-center rounded-xl bg-white px-5 text-sm font-medium text-zinc-900 shadow-lg shadow-black/10 hover:bg-white/90">
              How it works
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

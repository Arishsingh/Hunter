import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { Reveal } from "@/components/reveal";
import { Wordmark } from "@/components/brand/wordmark";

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

export function Footer() {
  return (
    <footer className="mx-auto max-w-6xl px-6 pt-20 pb-10">
      <div className="flex flex-wrap items-start justify-between gap-10">
        <div className="max-w-xs">
          <Wordmark className="h-4 w-auto text-zinc-900" />
          <p className="mt-3 text-[13px] leading-relaxed text-zinc-500">
            Job applications you can stand behind.
          </p>
        </div>
        <div className="flex gap-16 text-[13px]">
          <div className="space-y-2">
            <div className="font-medium text-zinc-900">Product</div>
            <a href="#what" className="block text-zinc-500 hover:text-zinc-900">What we do</a>
            <a href="#cards" className="block text-zinc-500 hover:text-zinc-900">Job cards</a>
            <a href="#steps" className="block text-zinc-500 hover:text-zinc-900">How it works</a>
            <a href="#faq" className="block text-zinc-500 hover:text-zinc-900">FAQ</a>
          </div>
          <div className="space-y-2">
            <div className="font-medium text-zinc-900">Account</div>
            <a href="#" className="block text-zinc-500 hover:text-zinc-900">Sign in</a>
            <a href="#" className="block text-zinc-500 hover:text-zinc-900">Export your data</a>
            <a href="#" className="block text-zinc-500 hover:text-zinc-900">Delete account</a>
          </div>
        </div>
      </div>
      <Wordmark className="mt-20 h-auto w-full text-zinc-100" />
      <div className="mt-6 flex justify-between text-[12px] text-zinc-400">
        <span>© 2026 Hunter</span>
        <span>Made with care, not with bots.</span>
      </div>
    </footer>
  );
}

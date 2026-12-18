import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import { AuthArt } from "@/components/auth/auth-art";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Sign in · HUNTER" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex min-h-svh bg-white">
      <div className="grid flex-1 gap-3 p-3 md:grid-cols-[1fr_1.08fr]">
        <section className="relative flex flex-col px-5 py-5 sm:px-10 sm:py-7">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" aria-label="HUNTER home" className="text-zinc-950">
              <Wordmark className="h-[18px] w-auto" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white py-2 pr-3.5 pl-3 text-[13.5px] font-medium text-zinc-700 transition-colors hover:border-zinc-950 hover:bg-zinc-950 hover:text-white"
            >
              <ArrowLeft className="size-[15px]" /> Back
            </Link>
          </div>

          <div className="my-auto w-full max-w-[380px] self-center py-14">
            <LoginForm searchParams={searchParams} />
          </div>

          <p className="text-center text-[12.5px] text-zinc-400 md:text-left">
            © 2026 Hunter ·{" "}
            <Link href="/#faq" className="hover:text-zinc-900">
              Questions
            </Link>
          </p>
        </section>

        <AuthArt />
      </div>
    </main>
  );
}

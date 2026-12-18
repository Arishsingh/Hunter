import { Suspense } from "react";
import { GoogleLink } from "./google-link";
import { GoogleButton, LoginError } from "./login-params";

/** Heading, any sign-in error, and the Google button. Rendered on the server, so it shows before scripts load. */
export function LoginForm({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <div>
      <span className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-[12px] font-medium text-blue-700">
        <span className="size-1.5 rounded-full bg-blue-600" /> Start hunting
      </span>
      <h1 className="text-[clamp(1.7rem,3vw,2.1rem)] leading-tight font-semibold tracking-[-0.03em] text-zinc-950">
        Welcome back
      </h1>
      <p className="mt-2 mb-7 text-[14.5px] leading-relaxed text-zinc-500">
        Sign in with your Google account to open your Hunter dashboard. New here? The same button creates your account.
      </p>

      <Suspense>
        <LoginError searchParams={searchParams} />
      </Suspense>

      <Suspense fallback={<GoogleLink href="/auth/google" />}>
        <GoogleButton searchParams={searchParams} />
      </Suspense>

      <p className="mt-5 text-center text-[12.5px] leading-relaxed text-zinc-400">
        We only read your name, email and profile picture.
        <br />
        Hunter never applies anywhere without your approval.
      </p>
    </div>
  );
}

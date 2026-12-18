import { GoogleLink } from "./google-link";

type Params = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** The reason the last sign-in failed, from ?err=. Rendered on the server per request. */
export async function LoginError({ searchParams }: { searchParams: Params }) {
  const err = one((await searchParams).err);
  if (!err) return null;
  return (
    <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-[13.5px] text-red-700">
      {err}
    </p>
  );
}

/** The Google button, carrying ?next= so the person lands back where they were going. */
export async function GoogleButton({ searchParams }: { searchParams: Params }) {
  const next = one((await searchParams).next);
  return <GoogleLink href={next ? `/auth/google?next=${encodeURIComponent(next)}` : "/auth/google"} />;
}

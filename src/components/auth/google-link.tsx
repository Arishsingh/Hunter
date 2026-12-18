const G_LOGO = (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.4 0 24 0 14.6 0 6.6 5.4 2.6 13.3l8 6.2C12.5 13.7 17.8 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z" />
    <path fill="#FBBC05" d="M10.6 28.5c-.5-1.4-.8-2.9-.8-4.5s.3-3.1.8-4.5l-8-6.2C1 16.5 0 20.1 0 24s1 7.5 2.6 10.7l8-6.2z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.2-13.4-9.9l-8 6.2C6.6 42.6 14.6 48 24 48z" />
  </svg>
);

export function GoogleLink({ href }: { href: string }) {
  return (
    <a
      href={href}
      data-google-signin
      className="flex w-full items-center justify-center gap-3 rounded-xl border border-zinc-950 bg-zinc-950 px-4 py-3.5 text-[15px] font-medium text-white transition-[transform,box-shadow] hover:-translate-y-px hover:shadow-[0_8px_22px_rgba(20,20,40,0.22)]"
    >
      <span className="grid size-6 place-items-center rounded-full bg-white">{G_LOGO}</span>
      Continue with Google
    </a>
  );
}

/**
 * Image loader for the static GitHub Pages build: there is no image server,
 * so serve the file as-is, under the site's sub-path.
 */
export default function imageLoader({ src, width }: { src: string; width: number }) {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return `${src.startsWith("/") ? base : ""}${src}?w=${width}`;
}

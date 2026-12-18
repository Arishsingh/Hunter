import { Intro } from "@/components/intro/intro";
import { Nav } from "@/components/nav";

/** The marketing site: the HUNTER intro and the floating nav. The login page and dashboard don't get these. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Intro />
      <Nav />
      {children}
    </>
  );
}

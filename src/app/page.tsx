import { Hero } from "@/components/sections/hero";
import { WhatWeDo } from "@/components/sections/what-we-do";
import { JobCards } from "@/components/sections/job-cards";
import { StackSteps } from "@/components/sections/stack-steps";
import { Goals } from "@/components/sections/goals";
import { Faq } from "@/components/sections/faq";
import { Cta, Footer } from "@/components/sections/cta";

export default function Home() {
  return (
    <main className="flex-1 bg-white">
      <Hero />
      <WhatWeDo />
      <JobCards />
      <StackSteps />
      <Goals />
      <Faq />
      <Cta />
      <Footer />
    </main>
  );
}

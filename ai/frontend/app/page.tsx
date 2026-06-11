import Hero from "@/components/Hero";
import ProductGrid from "@/components/ProductGrid";
import HomeAmbientLayer from "@/components/home/HomeAmbientLayer";
import HomeStatusRibbon from "@/components/home/HomeStatusRibbon";
import HomeEnterprisePillars from "@/components/home/HomeEnterprisePillars";
import HomeSpectrumDeck from "@/components/home/HomeSpectrumDeck";
import EnhancedFooter from "@/components/EnhancedFooter";

export default function Page() {
  return (
    <main className="home-page min-h-screen bg-transparent text-white relative overflow-hidden">
      <HomeAmbientLayer />
      <Hero />
      <HomeStatusRibbon />
      <HomeEnterprisePillars />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-20 md:py-28 relative z-20">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12 md:mb-16">
          <div>
            <span className="home-section-label">Platform Console</span>
            <h2 className="mt-4 text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white leading-[1.1]">
              Your{" "}
              <span className="home-text-chrome">command modules</span>
            </h2>
          </div>
          <p className="text-white/50 text-sm md:text-base max-w-md font-light md:text-right leading-relaxed">
            Agent builder, support, knowledge, CRM, HR, and voice — one workspace, governed access.
          </p>
        </div>

        <div className="relative">
          <div className="home-console-glow" />
          <ProductGrid />
        </div>
      </section>

      <HomeSpectrumDeck />
      <EnhancedFooter />
    </main>
  );
}

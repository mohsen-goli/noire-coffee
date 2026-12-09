import { CraftExperience } from "@/components/sections/CraftExperience";
import { HeroSection } from "@/components/sections/HeroSection";
import { StorySection } from "@/components/sections/StorySection";
import { CoffeeStudioSection } from "@/components/studio/CoffeeStudioSection";
import { Marquee } from "@/components/ui/Marquee";
import { MenuProviderShell } from "@/components/menu/MenuProviderShell";
import { MenuSection } from "@/components/menu/MenuSection";
import { OriginsSection } from "@/components/origins/OriginsSection";
import { RevealEngine } from "@/components/motion/RevealEngine";

const TENSION_MARQUEE = [
  "Chiaroscuro",
  "Single origin",
  "9 bar",
  "93 °C",
  "Stoneware",
  "Roasted weekly",
  "Frankfurt am Main",
] as const;

export default function HomePage() {
  return (
    <MenuProviderShell>
      <RevealEngine>
        <HeroSection />
        <Marquee
          items={TENSION_MARQUEE}
          tone="light"
          className="eyebrow-lg"
          separator="—"
        />
        <CraftExperience />
        <MenuSection />
        <OriginsSection />
        <CoffeeStudioSection />
        <StorySection />
      </RevealEngine>
    </MenuProviderShell>
  );
}

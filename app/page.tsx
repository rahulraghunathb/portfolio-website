import {
  HeroSection,
  SummarySection,
  ImpactSection,
  CapabilitiesSection,
  SkillsSection,
  ExperienceSection,
  ProjectsSection,
  EducationSection,
  ContactSection,
  Footer,
} from "@/components/sections"

export default function Home() {
  return (
    <main className="min-h-screen text-[color:var(--foreground)]">
      <HeroSection />
      <SummarySection />
      <ImpactSection />
      <CapabilitiesSection />
      <SkillsSection />
      <ExperienceSection />
      <ProjectsSection />
      <EducationSection />
      <ContactSection />
      <Footer />
    </main>
  )
}

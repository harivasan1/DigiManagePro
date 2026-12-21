import { useState } from 'react';
import { Seo } from '../components/Seo';
import {
  buildFaqJsonLd,
  buildOrganizationJsonLd,
  buildSoftwareAppJsonLd,
  buildWebSiteJsonLd,
} from '../config/seo';
import { useMotion } from '../motion';
import { PublicShell } from '../components/marketing/PublicShell';
import { HomeHeroSection } from '../components/marketing/HomeHeroSection';
import { HomeProductTourSection } from '../components/marketing/HomeProductTourSection';
import { HomeTryItSection } from '../components/marketing/HomeTryItSection';
import {
  FinalCtaSection,
  HomeFaqSection,
  HowItWorksSection,
  IntegrationsSection,
  OutcomeFeaturesSection,
  SecuritySection,
  VideoSection,
  WhoItsForSection,
} from '../components/marketing/HomeSections';
import { HOME_FAQS } from '../components/marketing/homeSectionsData';
import { VIDEO_SECTION_ID } from '../components/marketing/publicShellLogic';

export function HomeLandingPage() {
  const { shouldPauseMotion } = useMotion();
  const [videoStartSignal, setVideoStartSignal] = useState(0);

  const handleWatchVideo = () => {
    setVideoStartSignal((s) => s + 1);
    const el = document.getElementById(VIDEO_SECTION_ID) ?? document.getElementById('video');
    if (el) {
      el.scrollIntoView({ behavior: shouldPauseMotion ? 'auto' : 'smooth', block: 'center' });
    }
  };

  return (
    <PublicShell showMobileCta>
      <Seo
        path="/"
        jsonLd={[
          buildOrganizationJsonLd(),
          buildWebSiteJsonLd(),
          buildSoftwareAppJsonLd(),
          buildFaqJsonLd(HOME_FAQS.map((f) => ({ question: f.question, answer: f.answer }))),
        ]}
      />

      {/* Hero (Stage 2) */}
      <HomeHeroSection onWatchVideo={handleWatchVideo} />

      {/* 1. Is this for me */}
      <WhoItsForSection />

      {/* 2. How it works */}
      <HowItWorksSection />

      {/* 3. Product tour (accessible ARIA tabs) */}
      <HomeProductTourSection />

      {/* 4. Try it yourself (interactive mini demo) */}
      <HomeTryItSection />

      {/* 5. Features (6 outcome cards) */}
      <OutcomeFeaturesSection />

      {/* 6. Integrations */}
      <IntegrationsSection />

      {/* 7. Security & trust */}
      <SecuritySection />

      {/* 8. Video walkthrough (lazy loaded on interaction) */}
      <VideoSection startSignal={videoStartSignal} />

      {/* 9. FAQ (8 honest questions, answers always in DOM) */}
      <HomeFaqSection />

      {/* 10. Final CTA */}
      <FinalCtaSection />
    </PublicShell>
  );
}

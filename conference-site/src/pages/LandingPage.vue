<script setup>
// Public landing page, single scrolling page. Composed from section
// components so each stays small and the order reads like the page.
import AppHeader from '@/components/AppHeader.vue';
import HeroSection from '@/components/HeroSection.vue';
import AboutSection from '@/components/AboutSection.vue';
import ShowcaseSection from '@/components/ShowcaseSection.vue';
import RegistrationForm from '@/components/RegistrationForm.vue';
import SiteFooter from '@/components/SiteFooter.vue';
</script>

<template>
  <div class="min-h-screen bg-white">
    <AppHeader />
    <main>
      <HeroSection />
      <AboutSection />
      <ShowcaseSection />
      <RegistrationForm />
    </main>
    <SiteFooter />
  </div>
</template>

<script setup>
// "What is itta", sells the marketplace in a few sentences, plus three
// value props rendered as restrained icon cards in the itta surface tone.
const features = [
  {
    icon: 'ruler',
    title: 'Measured, not guessed',
    body: 'Real body measurements captured in-app become a precise, repeatable fit, every commission, every time.',
  },
  {
    icon: 'link',
    title: 'Clients meet makers',
    body: 'A marketplace that connects fashion clients with vetted tailors and designers, briefs to bids in one place.',
  },
  {
    icon: 'spark',
    title: 'Sketch to final stitch',
    body: 'Track a piece from first idea through milestones to delivery, payments, updates and proof, all in the app.',
  },
];
</script>

<template>
  <section id="about" class="section mx-auto max-w-6xl">
    <div class="section-lede">
      <!-- <p class="t-eyebrow mb-3">What is itta</p> -->
      <h2 class="t-display-lg">Where fashion meets technology.</h2>
      <p class="t-body-lg mx-auto mt-4 max-w-xl">
        A robust Fashion Ecosystem where premium fashion clients from diaspora and major Nigerian
        cities get connected to skilled and credible tailors/fashion designers, turning real
        measurements into a perfect fit, and delivering real value from first sketch to final stitch
        in one trusted place.
      </p>
    </div>

    <div class="mt-14 grid gap-4 sm:grid-cols-3">
      <div
        v-for="p in features"
        :key="p.title"
        class="card flex flex-col items-center gap-4 p-6 text-center transition-shadow hover:shadow-card"
      >
        <span class="grid h-12 w-12 place-items-center rounded-2xl bg-accent/10 text-accent">
          <svg
            class="h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <template v-if="p.icon === 'ruler'">
              <path d="M3 8l5-5 13 13-5 5z" />
              <path d="M8 7l1.5 1.5M11 10l1.5 1.5M14 13l1.5 1.5" />
            </template>
            <template v-else-if="p.icon === 'link'">
              <path d="M9 15l6-6" />
              <path d="M10.5 6.5l1-1a4 4 0 015.9 5.4l-2 2" />
              <path d="M13.5 17.5l-1 1a4 4 0 01-5.9-5.4l2-2" />
            </template>
            <template v-else>
              <path d="M12 3l1.9 4.6L18.5 9l-4.6 1.9L12 15l-1.9-4.1L5.5 9l4.6-1.4z" />
              <path d="M18.5 14.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
            </template>
          </svg>
        </span>
        <div>
          <h3 class="t-sub mb-1.5">{{ p.title }}</h3>
          <p class="t-body">{{ p.body }}</p>
        </div>
      </div>
    </div>
  </section>
</template>

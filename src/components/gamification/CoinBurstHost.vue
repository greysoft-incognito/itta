<script setup lang="ts">
import { computed } from 'vue';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();
const bursts = computed(() => ui.coinBursts);

function particles(count: number) {
  // Deterministic ring + drift offsets so re-rendering doesn't jitter
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    const radius = 60 + (i % 3) * 20;
    return {
      dx: Math.cos(angle) * radius,
      dy: Math.sin(angle) * radius - 30, // drift up a touch
      delay: (i % 5) * 30,
    };
  });
}
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[90] pointer-events-none">
      <div
        v-for="b in bursts"
        :key="b.id"
        class="coin-burst absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      >
        <!-- center number -->
        <div
          class="relative font-display font-extrabold text-gold drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
          :class="b.kind === 'tier-up' ? 'text-5xl' : 'text-3xl'"
        >
          +{{ b.amount }}
          <span class="ml-0.5 text-xl align-middle">¢</span>
        </div>
        <!-- particles -->
        <span
          v-for="(p, i) in particles(b.kind === 'tier-up' ? 18 : 10)"
          :key="i"
          class="coin-particle absolute top-1/2 left-1/2 w-2 h-2 rounded-full bg-gold shadow-[0_0_6px_rgba(212,166,56,0.7)]"
          :style="{
            '--dx': `${p.dx}px`,
            '--dy': `${p.dy}px`,
            animationDelay: `${p.delay}ms`,
          }"
        />
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.coin-burst {
  animation: burst-rise 1.4s cubic-bezier(0.16, 0.6, 0.2, 1) forwards;
}

.coin-particle {
  animation: particle-fly 1.2s cubic-bezier(0.18, 0.6, 0.2, 1) forwards;
  opacity: 0;
}

@keyframes burst-rise {
  0% {
    opacity: 0;
    transform: translate(-50%, -40%) scale(0.6);
  }
  18% {
    opacity: 1;
    transform: translate(-50%, -52%) scale(1.08);
  }
  35% {
    transform: translate(-50%, -52%) scale(1);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -78%) scale(0.9);
  }
}

@keyframes particle-fly {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.4);
  }
  20% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translate(calc(var(--dx) - 50%), calc(var(--dy) - 50%)) scale(0.8);
  }
}
</style>

<script setup lang="ts">
// Pure-CSS placeholder for stubbed sew-post visuals while real uploads
// are broken. Replaces an earlier inline-SVG version that wouldn't paint
// on some mobile WebKit builds. Always rendered absolutely-positioned
// to fill its parent (which already controls aspect-ratio + rounding).
</script>

<template>
  <div class="absolute inset-0 bg-gradient-to-br from-[#F4F1EA] to-[#E5DEC9]">
    <div class="absolute inset-0 grid place-items-center">
      <div class="relative w-[52%] aspect-[6/5] rounded-[10%] border-2 border-[#8A7233]/55">
        <span
          class="absolute top-[18%] left-[18%] w-[18%] aspect-square rounded-full border-2 border-[#8A7233]/55"
        />
        <span class="absolute bottom-[26%] left-[12%] right-[12%] h-[2px] bg-[#8A7233]/40" />
      </div>
    </div>
    <span
      class="absolute bottom-[8%] left-0 right-0 text-center text-[8.5px] font-bold tracking-[0.25em] text-[#8A7233]/70"
    >
      DEMO
    </span>
  </div>
</template>

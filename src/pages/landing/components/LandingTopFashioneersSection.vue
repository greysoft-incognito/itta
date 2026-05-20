<template>
  <section class="itta-section itta-home-rail-section">
    <div class="itta-section-head">
      <div>
        <div class="itta-section-kicker">Trusted makers</div>
        <div class="text-h6 text-weight-bold">Top fashioneers</div>
        <div class="text-body2 text-grey-7">
          Strong portfolios, recognizable specialties, and the kind of profiles that convert
          browsers into request starters.
        </div>
      </div>
      <BaseButton type="text" label="Browse all" to="/auth" />
    </div>
    <div class="itta-rail-wrap">
      <div class="row no-wrap scroll q-gutter-sm q-mt-sm itta-rail">
        <BaseCard
          v-for="fashioneer in fashioneers"
          :key="fashioneer.id"
          ui-key="card:fashioneer"
          class="itta-rail-card itta-rail-card--profile"
        >
          <div class="row items-center q-gutter-sm">
            <q-avatar size="48px" class="itta-fashioneer-avatar">
              {{
                fashioneer.name
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
              }}
            </q-avatar>
            <div>
              <div class="text-body2 text-weight-medium">
                {{ fashioneer.name }}
                <q-icon v-if="fashioneer.verified" name="verified" color="primary" size="16px" />
              </div>
              <div class="text-caption text-grey-7">
                {{ fashioneer.rating }} rating · {{ fashioneer.location }}
              </div>
            </div>
          </div>
          <div class="text-caption text-grey-7 q-mt-sm">
            {{ fashioneer.serviceInfo }}
          </div>
          <div class="itta-fashioneer-tags q-mt-sm">
            <q-chip
              v-for="item in fashioneer.specialties ?? []"
              :key="item"
              dense
              class="itta-fashioneer-tag"
            >
              {{ item }}
            </q-chip>
          </div>
          <BaseButton
            class="q-mt-sm"
            type="ghost"
            label="Open profile"
            :to="{ name: 'fashioneer.profile', params: { id: fashioneer.id } }"
          />
        </BaseCard>
        <BaseCard
          title="Browse all fashioneers"
          subtitle="Compare specialties before you request."
          ui-key="card:browse-fashioneer"
          class="itta-rail-card itta-rail-card--promo"
        >
          <BaseButton type="text" label="Explore" :to="{ name: 'fashioneer.listings' }" />
        </BaseCard>
      </div>
      <div class="itta-rail-arrow">
        <q-icon name="chevron_right" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';
import { profileApi } from 'src/services/api/profileApi';
import { passThroughMiddleware, useRequest } from 'src/services/alova';
import type { FashioneerProfile } from 'src/types/domain';

const { data: fashioneersResponse } = useRequest(profileApi.fetchTopFashioneerProfiles(), {
  middleware: passThroughMiddleware,
  initialData: [],
});
const fashioneers = computed(() => fashioneersResponse.value as FashioneerProfile[]);
</script>

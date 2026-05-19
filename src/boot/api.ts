import { defineBoot } from '#q-app/wrappers';
import { useAuthStore } from 'src/stores/auth-store';
import { useDesignsStore } from 'src/stores/designs-store';
import { useFabricsStore } from 'src/stores/fabrics-store';
import { useJobsStore } from 'src/stores/jobs-store';
import { useMeasurementsStore } from 'src/stores/measurements-store';
import { useNotificationsStore } from 'src/stores/notifications-store';
import { useProfileStore } from 'src/stores/profile-store';
import { useRequestsStore } from 'src/stores/requests-store';

export default defineBoot(async () => {
  const authStore = useAuthStore();
  const designsStore = useDesignsStore();
  const fabricsStore = useFabricsStore();
  const requestsStore = useRequestsStore();
  const jobsStore = useJobsStore();
  const measurementsStore = useMeasurementsStore();
  const notificationsStore = useNotificationsStore();
  const profileStore = useProfileStore();

  authStore.initialize();

  await Promise.allSettled([
    designsStore.fetchDesigns(),
    designsStore.fetchFeatured(),
    fabricsStore.fetchFabrics(),
    requestsStore.fetchRequests(),
    jobsStore.fetchJobs(),
    measurementsStore.fetchMeasurements(),
    notificationsStore.fetchNotifications(),
    profileStore.fetchCustomerProfile(),
    profileStore.fetchFashioneerProfile(),
  ]);
});

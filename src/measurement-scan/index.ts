// Public surface of the photo-based measurement scan module. Everything
// inside `src/measurement-scan/` is self-contained; the rest of the app
// only touches this barrel.
//
// To remove the feature: delete `src/measurement-scan/`, drop the route
// import in `src/router/index.ts`, and remove the `<ScanEntryButton>`
// usage in `src/pages/client/profile/measurements/MeasurementEditPage.vue`.
// The store seam (`applyEstimatedZones`, `estimated*`) is generic enough
// to live on regardless, or can be reverted in the same pass.

export { default as ScanEntryButton } from './components/ScanEntryButton.vue';

// The page itself is imported directly by `src/router/index.ts` -
// router routes need to be statically-analysable so Vite can chunk
// them, and re-exporting via a barrel would defeat that.

export type {
  MeasurementProvider,
  MeasurementEstimate,
  EstimatorInput,
  EstimateConfidence,
} from './provider';

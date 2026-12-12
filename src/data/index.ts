export {
  fetchShelters,
  subscribeToShelters,
  updateShelterManagement,
  updateShelterResources,
  validateShelterResourceUpdate,
} from './shelterService'
export type { ShelterResourceUpdate } from './shelterService'
export { fetchActiveHazards, subscribeToActiveHazards } from './hazardService'
export {
  approveHazardReport,
  createHazardReport,
  fetchPendingReports,
  rejectHazardReport,
  validateHazardReportInput,
} from './reportService'
export type { CreateHazardReportInput, PendingReportRow } from './reportService'
export { fetchRoadNetwork } from './roadService'

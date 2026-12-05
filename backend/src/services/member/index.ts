export { registerMember, loginMember } from './auth.service.js';
export type { RegisterMemberInput, LoginMemberInput, AuthResponse } from './auth.service.js';

export {
  getOwnProfile,
  updateOwnProfile,
  getProfileCompletion,
  calculateProfileCompletion,
} from './profile.service.js';
export type {
  UpdateProfileInput,
  SectionCompletion,
  ProfileCompletionResult,
} from './profile.service.js';

export { searchProfiles, getProfileById } from './search.service.js';
export type { SearchProfilesFilters, SearchProfilesResult } from './search.service.js';

export { sendInterest, listInterests, respondToInterest } from './interest.service.js';
export type {
  InterestAction,
  InterestListFilter,
  SendInterestResult,
  RespondInterestResult,
  PopulatedInterestItem,
} from './interest.service.js';

export { parseObjectId, sanitizeMediaForViewer, toSafeUser } from './helpers.js';
export type { SafeUserAuth, SanitizedMediaItem, SafeUserProfile } from './helpers.js';

import { UserProfile } from './types';

export const DEFAULT_MOCK_PROFILE: UserProfile = {
  name: 'Aarav Sharma',
  age: 20,
  gender: 'Male',
  state: 'West Bengal',
  district: 'Kolkata',
  educationLevel: 'Undergraduate',
  currentCourse: 'B.Tech',
  institutionType: 'Government',
  category: 'OBC',
  familyIncome: 180000,
  employmentStatus: 'Student',
  disabilityStatus: false,
  interests: ['Engineering', 'Technical Education', 'Research'],
  careerGoals: ['Software Developer', 'Higher Studies']
};

export const DEFAULT_MOCK_DOCUMENTS = ['Aadhaar Card', 'Marksheet'];

export const DEFAULT_SAVED_OPPORTUNITIES = ['pm-yashasvi-scholarship'];

/**
 * Gets the current profile from localStorage, falling back to mock data if not set.
 */
export function getSavedProfile(): UserProfile {
  if (typeof window === 'undefined') return DEFAULT_MOCK_PROFILE;
  try {
    const data = localStorage.getItem('goc_user_profile');
    if (!data) return DEFAULT_MOCK_PROFILE;
    
    const parsed = JSON.parse(data);
    // Fall back to default mock profile if name or age is missing
    if (!parsed || !parsed.name || !parsed.age) {
      return DEFAULT_MOCK_PROFILE;
    }
    return parsed;
  } catch {
    return DEFAULT_MOCK_PROFILE;
  }
}

/**
 * Saves the profile to localStorage.
 */
export function saveProfile(profile: UserProfile): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('goc_user_profile', JSON.stringify(profile));
  } catch (e) {
    console.error('Failed to save profile', e);
  }
}

/**
 * Gets the list of available documents from localStorage.
 */
export function getSavedDocuments(): string[] {
  if (typeof window === 'undefined') return DEFAULT_MOCK_DOCUMENTS;
  try {
    const data = localStorage.getItem('goc_user_documents');
    return data ? JSON.parse(data) : DEFAULT_MOCK_DOCUMENTS;
  } catch {
    return DEFAULT_MOCK_DOCUMENTS;
  }
}

/**
 * Saves the available documents to localStorage.
 */
export function saveDocuments(documents: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('goc_user_documents', JSON.stringify(documents));
  } catch (e) {
    console.error('Failed to save documents', e);
  }
}

/**
 * Gets the list of saved opportunity IDs from localStorage.
 */
export function getSavedOpportunities(): string[] {
  if (typeof window === 'undefined') return DEFAULT_SAVED_OPPORTUNITIES;
  try {
    const data = localStorage.getItem('goc_saved_opportunities');
    return data ? JSON.parse(data) : DEFAULT_SAVED_OPPORTUNITIES;
  } catch {
    return DEFAULT_SAVED_OPPORTUNITIES;
  }
}

/**
 * Saves saved opportunity IDs to localStorage.
 */
export function saveSavedOpportunities(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('goc_saved_opportunities', JSON.stringify(ids));
  } catch (e) {
    console.error('Failed to save bookmarks', e);
  }
}

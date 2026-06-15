import { Opportunity } from './types';
import { mockOpportunities } from './mock-data';

/**
 * Gets custom opportunities added/updated in the admin panel.
 */
export function getCustomOpportunities(): Opportunity[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem('goc_custom_opportunities');
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Failed to parse custom opportunities', e);
    return [];
  }
}

/**
 * Saves custom opportunities to localStorage.
 */
export function saveCustomOpportunities(opps: Opportunity[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('goc_custom_opportunities', JSON.stringify(opps));
  } catch (e) {
    console.error('Failed to save custom opportunities', e);
  }
}

/**
 * Gets the list of deleted mock opportunities to exclude them.
 */
export function getDeletedMockIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem('goc_deleted_mock_opportunities');
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

/**
 * Returns all active opportunities (mock opportunities + custom overrides, minus deleted items).
 */
export function getAllOpportunities(): Opportunity[] {
  const custom = getCustomOpportunities();
  const deletedIds = getDeletedMockIds();
  
  const customIds = new Set(custom.map(o => o.id));
  const filteredMock = mockOpportunities.filter(
    o => !customIds.has(o.id) && !deletedIds.includes(o.id)
  );
  
  return [...filteredMock, ...custom];
}

/**
 * Adds or updates an opportunity (saves to custom list).
 */
export function addOrUpdateOpportunity(opp: Opportunity): void {
  const custom = getCustomOpportunities();
  const idx = custom.findIndex(o => o.id === opp.id);
  
  if (idx !== -1) {
    custom[idx] = opp;
  } else {
    custom.push(opp);
  }
  
  saveCustomOpportunities(custom);
  
  // If it was previously marked as deleted, restore it
  const deletedIds = getDeletedMockIds();
  if (deletedIds.includes(opp.id)) {
    const filteredDeleted = deletedIds.filter(id => id !== opp.id);
    localStorage.setItem('goc_deleted_mock_opportunities', JSON.stringify(filteredDeleted));
  }
}

/**
 * Deletes an opportunity from custom list or marks a mock opportunity as deleted.
 */
export function deleteOpportunity(id: string): void {
  // 1. Remove from custom list
  const custom = getCustomOpportunities();
  const filteredCustom = custom.filter(o => o.id !== id);
  saveCustomOpportunities(filteredCustom);

  // 2. If it is a default mock opportunity, add to deleted list
  const isMock = mockOpportunities.some(o => o.id === id);
  if (isMock) {
    const deletedIds = getDeletedMockIds();
    if (!deletedIds.includes(id)) {
      deletedIds.push(id);
      if (typeof window !== 'undefined') {
        localStorage.setItem('goc_deleted_mock_opportunities', JSON.stringify(deletedIds));
      }
    }
  }
}

/**
 * Updates the verification timestamp of an opportunity.
 */
export function verifyOpportunity(id: string): void {
  const opps = getAllOpportunities();
  const opp = opps.find(o => o.id === id);
  if (opp) {
    // Save current ISO time
    const updatedOpp = {
      ...opp,
      // Store in tag/metadata or source description if needed, or inline
      tags: opp.tags.includes('Verified') ? opp.tags : [...opp.tags, 'Verified']
    };
    // Also, we can set custom attributes
    (updatedOpp as any).sourceLastVerified = new Date().toISOString();
    addOrUpdateOpportunity(updatedOpp);
  }
}

/**
 * Updates the deadline of an opportunity.
 */
export function updateOpportunityDeadline(id: string, newDeadline: string): void {
  const opps = getAllOpportunities();
  const opp = opps.find(o => o.id === id);
  if (opp) {
    const updatedOpp = {
      ...opp,
      deadline: new Date(newDeadline).toISOString()
    };
    addOrUpdateOpportunity(updatedOpp);
  }
}

/**
 * Resets all customizations to default.
 */
export function resetAllOpportunities(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('goc_custom_opportunities');
  localStorage.removeItem('goc_deleted_mock_opportunities');
}

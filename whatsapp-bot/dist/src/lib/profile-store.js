"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_SAVED_OPPORTUNITIES = exports.DEFAULT_MOCK_DOCUMENTS = exports.DEFAULT_MOCK_PROFILE = void 0;
exports.getSavedProfile = getSavedProfile;
exports.saveProfile = saveProfile;
exports.getSavedDocuments = getSavedDocuments;
exports.saveDocuments = saveDocuments;
exports.getSavedOpportunities = getSavedOpportunities;
exports.saveSavedOpportunities = saveSavedOpportunities;
exports.DEFAULT_MOCK_PROFILE = {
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
exports.DEFAULT_MOCK_DOCUMENTS = ['Aadhaar Card', 'Marksheet'];
exports.DEFAULT_SAVED_OPPORTUNITIES = ['pm-yashasvi-scholarship'];
/**
 * Gets the current profile from localStorage, falling back to mock data if not set.
 */
function getSavedProfile() {
    if (typeof window === 'undefined')
        return exports.DEFAULT_MOCK_PROFILE;
    try {
        const data = localStorage.getItem('goc_user_profile');
        if (!data)
            return exports.DEFAULT_MOCK_PROFILE;
        const parsed = JSON.parse(data);
        // Fall back to default mock profile if name or age is missing
        if (!parsed || !parsed.name || !parsed.age) {
            return exports.DEFAULT_MOCK_PROFILE;
        }
        return parsed;
    }
    catch {
        return exports.DEFAULT_MOCK_PROFILE;
    }
}
/**
 * Saves the profile to localStorage.
 */
function saveProfile(profile) {
    if (typeof window === 'undefined')
        return;
    try {
        localStorage.setItem('goc_user_profile', JSON.stringify(profile));
    }
    catch (e) {
        console.error('Failed to save profile', e);
    }
}
/**
 * Gets the list of available documents from localStorage.
 */
function getSavedDocuments() {
    if (typeof window === 'undefined')
        return exports.DEFAULT_MOCK_DOCUMENTS;
    try {
        const data = localStorage.getItem('goc_user_documents');
        return data ? JSON.parse(data) : exports.DEFAULT_MOCK_DOCUMENTS;
    }
    catch {
        return exports.DEFAULT_MOCK_DOCUMENTS;
    }
}
/**
 * Saves the available documents to localStorage.
 */
function saveDocuments(documents) {
    if (typeof window === 'undefined')
        return;
    try {
        localStorage.setItem('goc_user_documents', JSON.stringify(documents));
    }
    catch (e) {
        console.error('Failed to save documents', e);
    }
}
/**
 * Gets the list of saved opportunity IDs from localStorage.
 */
function getSavedOpportunities() {
    if (typeof window === 'undefined')
        return exports.DEFAULT_SAVED_OPPORTUNITIES;
    try {
        const data = localStorage.getItem('goc_saved_opportunities');
        return data ? JSON.parse(data) : exports.DEFAULT_SAVED_OPPORTUNITIES;
    }
    catch {
        return exports.DEFAULT_SAVED_OPPORTUNITIES;
    }
}
/**
 * Saves saved opportunity IDs to localStorage.
 */
function saveSavedOpportunities(ids) {
    if (typeof window === 'undefined')
        return;
    try {
        localStorage.setItem('goc_saved_opportunities', JSON.stringify(ids));
    }
    catch (e) {
        console.error('Failed to save bookmarks', e);
    }
}

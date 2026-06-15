import { UserProfile, Opportunity } from '../../src/lib/types';

// Extend Opportunity type locally to include source verification details
export interface ExtendedOpportunity extends Opportunity {
  sourceName?: string;
  sourceUrl?: string;
  sourceLastVerified?: string;
}

/**
 * Maps a camelCase UserProfile object to snake_case DB fields for insertion/updating.
 */
export function mapProfileToDb(profile: UserProfile) {
  return {
    name: profile.name,
    age: profile.age,
    gender: profile.gender,
    state: profile.state,
    district: profile.district,
    education_level: profile.educationLevel,
    current_course: profile.currentCourse || 'None',
    institution_type: profile.institutionType || 'None',
    category: profile.category,
    family_income: profile.familyIncome,
    employment_status: profile.employmentStatus,
    disability_status: !!profile.disabilityStatus,
    interests: profile.interests || [],
    career_goals: profile.careerGoals || []
  };
}

/**
 * Maps a snake_case DB profile object back to a camelCase UserProfile.
 */
export function mapProfileFromDb(dbProfile: any): UserProfile {
  return {
    name: dbProfile.name || 'Citizen',
    age: Number(dbProfile.age) || 20,
    gender: dbProfile.gender || 'Other',
    state: dbProfile.state || 'Delhi',
    district: dbProfile.district || 'General',
    educationLevel: dbProfile.education_level || 'Undergraduate',
    currentCourse: dbProfile.current_course || 'None',
    institutionType: dbProfile.institution_type || 'None',
    category: dbProfile.category || 'General',
    familyIncome: Number(dbProfile.family_income) || 0,
    employmentStatus: dbProfile.employment_status || 'Student',
    disabilityStatus: !!dbProfile.disability_status,
    interests: dbProfile.interests || [],
    careerGoals: dbProfile.career_goals || []
  };
}

/**
 * Maps a camelCase Opportunity object to snake_case DB columns for seeding and admin APIs.
 */
export function mapOpportunityToDb(opp: ExtendedOpportunity) {
  return {
    title: opp.title,
    slug: opp.slug,
    short_description: opp.shortDescription,
    full_description: opp.fullDescription,
    category: opp.category,
    estimated_benefit_value: opp.estimatedBenefitValue,
    benefit_type: opp.benefitType,
    deadline: opp.deadline,
    application_link: opp.applicationLink,
    official_source_link: opp.officialSourceLink,
    required_documents: opp.requiredDocuments,
    eligibility_rules: opp.eligibilityRules,
    faq: opp.faq || [],
    tags: opp.tags || [],
    source: opp.sourceName || opp.source || 'Government of India',
    // New source verification columns
    source_name: opp.sourceName || opp.source || 'Government of India',
    source_url: opp.sourceUrl || opp.officialSourceLink || 'https://scholarships.gov.in/',
    source_last_verified: opp.sourceLastVerified || new Date().toISOString()
  };
}

/**
 * Maps a snake_case DB opportunity object to camelCase ExtendedOpportunity.
 */
export function mapOpportunityFromDb(dbOpp: any): ExtendedOpportunity {
  return {
    id: dbOpp.slug, // Map slug to id to preserve matching logic expectations
    title: dbOpp.title,
    slug: dbOpp.slug,
    shortDescription: dbOpp.short_description,
    fullDescription: dbOpp.full_description,
    category: dbOpp.category,
    estimatedBenefitValue: Number(dbOpp.estimated_benefit_value),
    benefitType: dbOpp.benefit_type,
    deadline: dbOpp.deadline,
    applicationLink: dbOpp.application_link,
    officialSourceLink: dbOpp.official_source_link,
    requiredDocuments: dbOpp.required_documents || [],
    eligibilityRules: dbOpp.eligibility_rules || {},
    faq: dbOpp.faq || [],
    tags: dbOpp.tags || [],
    source: dbOpp.source_name || dbOpp.source || 'Government of India',
    // New verification fields
    sourceName: dbOpp.source_name || dbOpp.source || 'Government of India',
    sourceUrl: dbOpp.source_url || dbOpp.official_source_link || 'https://scholarships.gov.in/',
    sourceLastVerified: dbOpp.source_last_verified || new Date().toISOString()
  };
}

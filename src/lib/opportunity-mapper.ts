import { Opportunity, UserProfile } from './types';

export interface FlatOpportunity {
  id: string;
  title: string;
  description: string;
  opportunity_type: 'scholarship' | 'central_job' | 'state_job' | 'central_scheme' | 'state_scheme' | 'subsidy' | 'pension' | 'fellowship' | 'internship' | 'grant' | 'skill_program' | string;
  source_name: string;
  source_url: string;
  source_last_verified: string;
  state: string;
  age_min: number | null;
  age_max: number | null;
  income_limit: number | null;
  education_requirement: string | null;
  category_requirement: string | null;
  benefit_amount: number;
  salary_amount: number | null;
  application_deadline: string;
  status: 'open' | 'closed' | string;
  slug?: string;
  required_documents?: string[];
  faq?: any[];
  tags?: string[];
}

/**
 * Maps a flat database opportunity to the structured rules-engine Opportunity object.
 */
export function mapFlatToOpportunity(flat: FlatOpportunity): Opportunity {
  const slug = flat.slug || flat.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  
  // Construct rules dynamically
  const eligibilityRules: any = {};

  // 1. State Rule
  if (flat.state && flat.state !== 'All India') {
    eligibilityRules.state = { op: '==', val: flat.state };
  }

  // 2. Age Range Rule using discrete array 'in' check to support min/max limits
  if (flat.age_min !== null || flat.age_max !== null) {
    const min = flat.age_min !== null ? Number(flat.age_min) : 1;
    const max = flat.age_max !== null ? Number(flat.age_max) : 110;
    const allowedAges: number[] = [];
    for (let a = min; a <= max; a++) {
      allowedAges.push(a);
    }
    eligibilityRules.age = { op: 'in', val: allowedAges };
  }

  // 3. Family Income Limit Rule
  if (flat.income_limit !== null && Number(flat.income_limit) >= 0) {
    eligibilityRules.familyIncome = { op: '<=', val: Number(flat.income_limit) };
  }

  // 4. Education Level Requirement
  if (flat.education_requirement) {
    const list = flat.education_requirement.split(',').map(s => s.trim()).filter(Boolean);
    if (list.length > 0) {
      eligibilityRules.educationLevel = { op: 'in', val: list };
    }
  }

  // 5. Category Requirement
  if (flat.category_requirement) {
    const list = flat.category_requirement.split(',').map(s => s.trim()).filter(Boolean);
    if (list.length > 0) {
      eligibilityRules.category = { op: 'in', val: list };
    }
  }

  // Determine Benefit Value:
  const benefitValue = flat.benefit_amount > 0 
    ? Number(flat.benefit_amount) 
    : (flat.salary_amount ? Number(flat.salary_amount) : 0);

  // Map Category:
  let categoryLabel = 'Scholarship';
  if (flat.opportunity_type === 'central_job' || flat.opportunity_type === 'state_job') {
    categoryLabel = 'Government Job';
  } else if (flat.opportunity_type === 'central_scheme' || flat.opportunity_type === 'state_scheme') {
    categoryLabel = 'Government Scheme';
  } else if (flat.opportunity_type === 'subsidy') {
    categoryLabel = 'Subsidy';
  } else if (flat.opportunity_type === 'fellowship') {
    categoryLabel = 'Fellowship';
  } else if (flat.opportunity_type === 'grant') {
    categoryLabel = 'Startup Grant';
  } else if (flat.opportunity_type === 'internship') {
    categoryLabel = 'Internship';
  } else if (flat.opportunity_type === 'pension') {
    categoryLabel = 'Pension Scheme';
  } else if (flat.opportunity_type === 'skill_program') {
    categoryLabel = 'Skill Program';
  }

  return {
    id: flat.id || slug,
    title: flat.title,
    slug: slug,
    shortDescription: flat.description ? flat.description.substring(0, 150) + (flat.description.length > 150 ? '...' : '') : '',
    fullDescription: flat.description || '',
    category: categoryLabel,
    estimatedBenefitValue: benefitValue,
    benefitType: flat.salary_amount ? 'Monthly Salary' : 'Direct Benefit Transfer',
    deadline: flat.application_deadline,
    applicationLink: flat.source_url,
    officialSourceLink: flat.source_url,
    requiredDocuments: flat.required_documents || ['Aadhaar Card'],
    eligibilityRules,
    faq: flat.faq || [],
    tags: flat.tags || [categoryLabel, flat.state],
    source: flat.source_name
  };
}

/**
 * Helper to translate a rules-engine Opportunity back into a flat DB record.
 */
export function mapOpportunityToFlat(opp: Opportunity): FlatOpportunity {
  const stateRule = opp.eligibilityRules.state;
  const state = stateRule ? String(stateRule.val) : 'All India';

  // Age limits parsing
  let age_min: number | null = null;
  let age_max: number | null = null;
  const ageRule = opp.eligibilityRules.age;
  if (ageRule && Array.isArray(ageRule.val) && ageRule.val.length > 0) {
    age_min = Math.min(...ageRule.val.map(Number));
    age_max = Math.max(...ageRule.val.map(Number));
  } else if (ageRule) {
    if (ageRule.op === '>=') age_min = Number(ageRule.val);
    if (ageRule.op === '<=') age_max = Number(ageRule.val);
    if (ageRule.op === '==') { age_min = Number(ageRule.val); age_max = Number(ageRule.val); }
  }

  // Income limit
  const incomeRule = opp.eligibilityRules.familyIncome;
  const income_limit = incomeRule ? Number(incomeRule.val) : null;

  // Education level
  const eduRule = opp.eligibilityRules.educationLevel;
  const education_requirement = eduRule 
    ? (Array.isArray(eduRule.val) ? eduRule.val.join(', ') : String(eduRule.val)) 
    : null;

  // Category
  const catRule = opp.eligibilityRules.category;
  const category_requirement = catRule
    ? (Array.isArray(catRule.val) ? catRule.val.join(', ') : String(catRule.val))
    : null;

  let oppType = 'scholarship';
  if (opp.category === 'Government Job') oppType = 'central_job';
  else if (opp.category === 'Government Scheme') oppType = 'central_scheme';
  else if (opp.category === 'Subsidy') oppType = 'subsidy';
  else if (opp.category === 'Fellowship') oppType = 'fellowship';
  else if (opp.category === 'Startup Grant') oppType = 'grant';
  else if (opp.category === 'Internship') oppType = 'internship';
  else if (opp.category === 'Pension Scheme') oppType = 'pension';
  else if (opp.category === 'Skill Program') oppType = 'skill_program';

  return {
    id: opp.id,
    title: opp.title,
    description: opp.fullDescription,
    opportunity_type: oppType,
    source_name: opp.source,
    source_url: opp.officialSourceLink,
    source_last_verified: new Date().toISOString(),
    state,
    age_min,
    age_max,
    income_limit,
    education_requirement,
    category_requirement,
    benefit_amount: oppType.includes('job') ? 0 : opp.estimatedBenefitValue,
    salary_amount: oppType.includes('job') ? opp.estimatedBenefitValue : null,
    application_deadline: opp.deadline,
    status: 'open',
    slug: opp.slug,
    required_documents: opp.requiredDocuments,
    faq: opp.faq,
    tags: opp.tags
  };
}

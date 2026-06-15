export interface UserProfile {
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other' | string;
  state: string;
  district: string;
  educationLevel: string; // 'Class 10', 'Class 12', 'Undergraduate', 'Postgraduate', 'PhD', 'Uneducated'
  currentCourse: string; // e.g. 'B.Tech', 'Class 12 Science', 'None'
  institutionType: string; // 'Government', 'Private', 'Government-aided', 'None'
  category: 'General' | 'OBC' | 'SC' | 'ST' | 'EWS' | string;
  familyIncome: number;
  employmentStatus: string; // 'Student', 'Employed', 'Unemployed', 'Self-employed'
  disabilityStatus: boolean;
  interests: string[];
  careerGoals: string[];
}

export interface RuleCondition {
  op: '<' | '<=' | '>' | '>=' | '==' | 'in' | 'contains';
  val: string | number | boolean | string[] | number[];
}

export interface EligibilityRules {
  age?: RuleCondition;
  familyIncome?: RuleCondition;
  state?: RuleCondition;
  category?: RuleCondition;
  gender?: RuleCondition;
  educationLevel?: RuleCondition;
  disabilityStatus?: RuleCondition;
  [key: string]: RuleCondition | undefined;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface Opportunity {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  category: 'Scholarship' | 'Government Scheme' | 'Subsidy' | 'Fellowship' | 'Startup Grant' | 'Internship' | string;
  estimatedBenefitValue: number;
  benefitType: 'Direct Benefit Transfer' | 'Fee Waiver' | 'Stipend' | 'Subsidy' | 'Loan' | string;
  deadline: string; // ISO string or date representation
  applicationLink: string;
  officialSourceLink: string;
  requiredDocuments: string[];
  eligibilityRules: EligibilityRules;
  faq: FAQItem[];
  tags: string[];
  source: string; // Official body sponsoring the scheme
}

export type EligibilityStatus = 'eligible' | 'nearly_eligible' | 'missing_documents' | 'profile_incomplete' | 'ineligible';

export interface MatchResult {
  opportunityId: string;
  isEligible: boolean;
  matchScore: number; // 0 to 100
  status: EligibilityStatus;
  metRules: string[];
  failedRules: string[];
  missingDocuments: string[];
}

export interface UserDocument {
  documentType: string;
  isAvailable: boolean;
  fileUrl?: string;
  updatedAt: string;
}

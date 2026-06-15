export const mockOpportunities = [
    {
        id: 'pm-yashasvi-scholarship',
        title: 'PM Yashasvi Financial Aid Scheme',
        slug: 'pm-yashasvi-scholarship',
        shortDescription: 'Provides up to ₹1,25,000 per year in direct financial assistance for OBC, EBC, and DNT senior secondary students.',
        fullDescription: 'The Prime Minister Young Achievers Scholarship Award Scheme for Vibrant India (PM YASHASVI) is a high-value financial support program established by the Ministry of Social Justice and Empowerment. It awards direct benefit transfers to meritorious students from Other Backward Classes (OBC), Economically Backward Classes (EBC), and De-Notified Tribes (DNT) to secure and fund their high school education without financial burden.',
        category: 'Scholarship',
        estimatedBenefitValue: 125000,
        benefitType: 'Direct Benefit Transfer',
        deadline: '2026-08-31T23:59:59Z',
        applicationLink: 'https://yet.nta.ac.in/',
        officialSourceLink: 'https://socialjustice.gov.in/schemes/',
        requiredDocuments: ['Aadhaar Card', 'Income Certificate', 'Caste Certificate', 'Marksheet'],
        eligibilityRules: {
            age: { op: '<=', val: 20 },
            familyIncome: { op: '<=', val: 250000 },
            category: { op: 'in', val: ['OBC', 'EBC', 'DNT'] },
            educationLevel: { op: 'in', val: ['Class 10', 'Class 11', 'Class 12'] }
        },
        faq: [
            {
                question: 'Who is eligible for PM Yashasvi?',
                answer: 'Students belonging to OBC, EBC, and DNT categories whose family income is less than ₹2.5 Lakhs per annum, and who are currently studying in Class 11 or 12.'
            },
            {
                question: 'What is the selection process?',
                answer: 'Selection is based on merit in the YASHASVI Entrance Test (YET) conducted by the National Testing Agency (NTA).'
            }
        ],
        tags: ['Education Support', 'High School', 'OBC Benefits'],
        source: 'Ministry of Social Justice & Empowerment, Govt of India'
    },
    {
        id: 'post-matric-sc-scholarship',
        title: 'Post-Matric Tuition Waiver & Stipend for SC Students',
        slug: 'post-matric-sc-scholarship',
        shortDescription: 'Full tuition fee waiver and monthly maintenance stipend for Scheduled Caste (SC) students pursuing college degrees.',
        fullDescription: 'The Post-Matric Scholarship Scheme for Scheduled Castes is a centrally sponsored welfare program. It provides complete fee waivers and direct monthly bank transfers to SC students pursuing undergraduate, graduate, or professional degrees, ensuring that finance is never a barrier to higher education.',
        category: 'Scholarship',
        estimatedBenefitValue: 75000,
        benefitType: 'Fee Waiver',
        deadline: '2026-10-15T23:59:59Z',
        applicationLink: 'https://scholarships.gov.in/',
        officialSourceLink: 'https://socialjustice.gov.in/',
        requiredDocuments: ['Aadhaar Card', 'Income Certificate', 'Caste Certificate', 'Residence Certificate', 'Marksheet'],
        eligibilityRules: {
            category: { op: '==', val: 'SC' },
            familyIncome: { op: '<=', val: 250000 },
            educationLevel: { op: 'in', val: ['Undergraduate', 'Postgraduate', 'PhD'] }
        },
        faq: [
            {
                question: 'Does this cover fees for private colleges?',
                answer: 'Yes, it covers tuition fees and non-refundable fees up to the limits set by the state scholarship committee, even in private institutions.'
            },
            {
                question: 'What is the income limit?',
                answer: 'The annual family income from all sources must not exceed ₹2,50,000.'
            }
        ],
        tags: ['College Funding', 'SC Benefits', 'Stipends'],
        source: 'Ministry of Social Justice & Empowerment, Govt of India'
    },
    {
        id: 'pragati-scholarship-girls',
        title: 'Pragati Technical Degree Grant for Girls',
        slug: 'pragati-scholarship-girls',
        shortDescription: 'AICTE support offering ₹50,000 per year directly to female students pursuing technical degree programs.',
        fullDescription: 'The Pragati Scheme provides an annual financial grant of ₹50,000 directly to female students admitted to technical education courses (such as B.Tech, B.E., or Pharmacy). It aims to empower girls with financial aid to pursue technical and engineering careers.',
        category: 'Scholarship',
        estimatedBenefitValue: 50000,
        benefitType: 'Stipend',
        deadline: '2026-09-30T23:59:59Z',
        applicationLink: 'https://www.aicte-india.org/schemes/students-development-schemes',
        officialSourceLink: 'https://www.aicte-india.org/',
        requiredDocuments: ['Aadhaar Card', 'Income Certificate', 'Marksheet', 'Admission Letter'],
        eligibilityRules: {
            gender: { op: '==', val: 'Female' },
            familyIncome: { op: '<=', val: 800000 },
            educationLevel: { op: 'in', val: ['Undergraduate'] }
        },
        faq: [
            {
                question: 'Can two girls from the same family apply?',
                answer: 'Yes, a maximum of two girls per family are eligible to receive benefits under this scheme.'
            },
            {
                question: 'Is it renewable?',
                answer: 'Yes, it is renewable every year of the course based on passing marks and good conduct.'
            }
        ],
        tags: ['Engineering Grant', 'Women in Tech', 'AICTE Benefits'],
        source: 'AICTE (All India Council for Technical Education)'
    },
    {
        id: 'startup-india-seed-fund',
        title: 'Startup India Seed Grant Scheme',
        slug: 'startup-india-seed-fund',
        shortDescription: 'Up to ₹20 Lakhs in seed grants for early-stage entrepreneurs to build and validate their prototypes.',
        fullDescription: 'The Startup India Seed Fund Scheme (SISFS) provides financial grants of up to ₹20 Lakhs for proof of concept, prototype development, and product trials. It offers additional support of up to ₹50 Lakhs through convertible debentures for market entry and scaling.',
        category: 'Startup Grant',
        estimatedBenefitValue: 2000000,
        benefitType: 'Loan',
        deadline: '2026-12-31T23:59:59Z',
        applicationLink: 'https://seedfund.startupindia.gov.in/',
        officialSourceLink: 'https://www.startupindia.gov.in/',
        requiredDocuments: ['Aadhaar Card', 'Business Plan/Pitch Deck'],
        eligibilityRules: {
            employmentStatus: { op: 'in', val: ['Self-employed', 'Unemployed'] }
        },
        faq: [
            {
                question: 'Does my startup need to be registered?',
                answer: 'Yes, the startup must be recognized by DPIIT and incorporated not more than 2 years ago at the time of application.'
            },
            {
                question: 'How is the fund disbursed?',
                answer: 'Up to ₹20 Lakhs is disbursed as a grant for validation of proof of concept or prototype development, and up to ₹50 Lakhs as investment via convertible debentures or debt for market entry.'
            }
        ],
        tags: ['Business Seed Fund', 'Startup India', 'Entrepreneur Grant'],
        source: 'DPIIT, Ministry of Commerce and Industry'
    },
    {
        id: 'pm-research-fellowship',
        title: 'Prime Minister Research Fellowship (PMRF)',
        slug: 'pm-research-fellowship',
        shortDescription: 'High-value fellowship awarding ₹70,000 - ₹80,000 monthly for PhD research in elite Indian institutions.',
        fullDescription: 'The PMRF scheme is the highest-value doctoral support fellowship in India. It awards monthly stipends between ₹70,000 and ₹80,000, plus an annual contingency research grant of ₹2 Lakhs, to attract top talent into doctoral research at IITs, IISc, NITs, and IISERs.',
        category: 'Fellowship',
        estimatedBenefitValue: 960000,
        benefitType: 'Stipend',
        deadline: '2026-07-20T23:59:59Z',
        applicationLink: 'https://pmrf.in/',
        officialSourceLink: 'https://pmrf.in/',
        requiredDocuments: ['Aadhaar Card', 'Marksheet', 'Research Proposal'],
        eligibilityRules: {
            educationLevel: { op: 'in', val: ['Postgraduate', 'PhD'] }
        },
        faq: [
            {
                question: 'What is the amount of the fellowship?',
                answer: 'The fellowship starts at ₹70,000 per month for years 1 & 2, increments to ₹75,000 for year 3, and reaches ₹80,000 for years 4 & 5, plus a contingency grant of ₹2 Lakhs per year.'
            },
            {
                question: 'Can direct PhD students apply?',
                answer: 'Yes, students who have completed or are in the final year of B.Tech or M.Sc/M.Tech with CGPA >= 8.0 can apply for direct entry.'
            }
        ],
        tags: ['Research Funding', 'PhD Stipend', 'Central Fellowship'],
        source: 'Ministry of Education, Government of India'
    },
    {
        id: 'national-means-cum-merit',
        title: 'National Means-Cum-Merit Scholarship Grant',
        slug: 'national-means-cum-merit',
        shortDescription: 'Welfare benefit of ₹12,000 per annum for meritorious middle-school students from economically weaker sections.',
        fullDescription: 'The National Means-cum-Merit Scholarship Scheme (NMMSS) awards annual financial grants of ₹12,000 to high-performing school students belonging to economically weaker sections. It aims to reduce dropouts between Class 8 and Class 9 and encourage secondary school completion.',
        category: 'Scholarship',
        estimatedBenefitValue: 12000,
        benefitType: 'Direct Benefit Transfer',
        deadline: '2026-11-30T23:59:59Z',
        applicationLink: 'https://scholarships.gov.in/',
        officialSourceLink: 'https://www.education.gov.in/',
        requiredDocuments: ['Aadhaar Card', 'Income Certificate', 'Marksheet'],
        eligibilityRules: {
            familyIncome: { op: '<=', val: 350000 },
            educationLevel: { op: 'in', val: ['Class 8', 'Class 9', 'Class 10'] }
        },
        faq: [
            {
                question: 'What is the qualification exam?',
                answer: 'Each State/UT conducts its own test consisting of a Mental Ability Test (MAT) and a Scholastic Aptitude Test (SAT) for selection of students.'
            },
            {
                question: 'Are private school students eligible?',
                answer: 'No, this scholarship is only for students studying in Government, Government-aided, and Local Body schools.'
            }
        ],
        tags: ['EWS Benefit', 'Middle School Support', 'Central Grants'],
        source: 'Ministry of Education, Government of India'
    }
];

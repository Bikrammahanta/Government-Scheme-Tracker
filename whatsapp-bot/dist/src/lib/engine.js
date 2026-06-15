/**
 * Checks whether a given user profile satisfies an opportunity's criteria.
 * Returns a MatchResult with eligibility status, a score, and arrays of met/failed rules and missing documents.
 */
export function evaluateEligibility(profile, opportunity, userDocuments // e.g., ["Aadhaar Card", "Income Certificate"]
) {
    const rules = opportunity.eligibilityRules;
    const metRules = [];
    const failedRules = [];
    const ruleKeys = Object.keys(rules);
    // 1. Check if profile is incomplete
    // The 5 core parameters required: state, age, educationLevel, category, familyIncome
    const hasState = !!profile.state && profile.state !== '';
    const hasAge = typeof profile.age === 'number' && profile.age > 0;
    const hasEdu = !!profile.educationLevel && profile.educationLevel !== '';
    const hasCat = !!profile.category && profile.category !== '';
    const hasInc = typeof profile.familyIncome === 'number' && profile.familyIncome >= 0;
    const isProfileIncomplete = !hasState || !hasAge || !hasEdu || !hasCat || !hasInc;
    if (isProfileIncomplete) {
        // Return early with profile_incomplete status
        return {
            opportunityId: opportunity.id,
            isEligible: false,
            matchScore: 30, // Base match score for visibility
            status: 'profile_incomplete',
            metRules: [],
            failedRules: ['Profile details incomplete'],
            missingDocuments: opportunity.requiredDocuments
        };
    }
    // 2. Evaluate rules
    for (const key of ruleKeys) {
        const cond = rules[key];
        if (!cond)
            continue;
        const profileKey = key;
        const userVal = profile[profileKey];
        if (userVal === undefined || userVal === null) {
            failedRules.push(`${key} (Missing from profile)`);
            continue;
        }
        let isMatch = false;
        switch (cond.op) {
            case '<':
                isMatch = Number(userVal) < Number(cond.val);
                break;
            case '<=':
                isMatch = Number(userVal) <= Number(cond.val);
                break;
            case '>':
                isMatch = Number(userVal) > Number(cond.val);
                break;
            case '>=':
                isMatch = Number(userVal) >= Number(cond.val);
                break;
            case '==':
                if (typeof userVal === 'string' && typeof cond.val === 'string') {
                    isMatch = userVal.trim().toLowerCase() === cond.val.trim().toLowerCase();
                }
                else if (typeof userVal === 'boolean' && typeof cond.val === 'boolean') {
                    isMatch = userVal === cond.val;
                }
                else {
                    isMatch = String(userVal) === String(cond.val);
                }
                break;
            case 'in':
                if (Array.isArray(cond.val)) {
                    const checkVal = String(userVal).trim().toLowerCase();
                    isMatch = cond.val.some((v) => String(v).trim().toLowerCase() === checkVal);
                }
                break;
            case 'contains':
                if (Array.isArray(userVal)) {
                    const checkVal = String(cond.val).trim().toLowerCase();
                    isMatch = userVal.some((v) => String(v).trim().toLowerCase() === checkVal);
                }
                break;
            default:
                isMatch = false;
        }
        const formattedRule = formatRuleDescription(key, cond);
        if (isMatch) {
            metRules.push(formattedRule);
        }
        else {
            failedRules.push(formattedRule);
        }
    }
    // 3. Evaluate required documents
    const missingDocuments = opportunity.requiredDocuments.filter((doc) => !userDocuments.some((ud) => ud.trim().toLowerCase() === doc.trim().toLowerCase()));
    // 4. Compute Status and Match Score
    let status;
    let matchScore = 0;
    let isEligible = false;
    const failedCount = failedRules.length;
    if (failedCount > 1) {
        status = 'ineligible';
        const totalRulesCount = ruleKeys.length;
        const metRulesCount = metRules.length;
        matchScore = totalRulesCount > 0 ? Math.round((metRulesCount / totalRulesCount) * 40) : 0;
    }
    else if (failedCount === 1) {
        status = 'nearly_eligible';
        matchScore = 75; // Predefined solid score for "nearly eligible"
    }
    else {
        // All profile rules pass. Are documents missing?
        isEligible = true;
        if (missingDocuments.length > 0) {
            status = 'missing_documents';
            matchScore = Math.max(80, 95 - missingDocuments.length * 5); // 80% to 90%
        }
        else {
            status = 'eligible';
            matchScore = 100;
        }
        // Boost score if the opportunity matches interests
        const hasInterestMatch = opportunity.tags.some((tag) => (profile.interests || []).some((interest) => interest.toLowerCase().includes(tag.toLowerCase())) ||
            (profile.careerGoals || []).some((goal) => goal.toLowerCase().includes(tag.toLowerCase())));
        if (hasInterestMatch && matchScore < 100) {
            matchScore = Math.min(98, matchScore + 3);
        }
    }
    return {
        opportunityId: opportunity.id,
        isEligible,
        matchScore,
        status,
        metRules,
        failedRules,
        missingDocuments
    };
}
/**
 * Generates a human-readable description of a rule condition for explanations
 */
function formatRuleDescription(key, cond) {
    const label = formatKeyLabel(key);
    switch (cond.op) {
        case '<':
            return `${label} must be less than ${cond.val}`;
        case '<=':
            return `${label} must be at most ${cond.val}`;
        case '>':
            return `${label} must be greater than ${cond.val}`;
        case '>=':
            return `${label} must be at least ${cond.val}`;
        case '==':
            if (typeof cond.val === 'boolean') {
                return cond.val ? `${label} is required` : `${label} is not required`;
            }
            return `${label} must be ${cond.val}`;
        case 'in':
            if (Array.isArray(cond.val)) {
                return `${label} must be one of: ${cond.val.join(', ')}`;
            }
            return `${label} must be ${cond.val}`;
        case 'contains':
            return `${label} must include ${cond.val}`;
        default:
            return `${label} rule`;
    }
}
function formatKeyLabel(key) {
    const result = key.replace(/([A-Z])/g, ' $1');
    const finalResult = result.charAt(0).toUpperCase() + result.slice(1);
    if (finalResult === 'Family Income')
        return 'Annual Family Income';
    if (finalResult === 'Disability Status')
        return 'Disability Category';
    return finalResult;
}

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCopilotResponse = getCopilotResponse;
/**
 * Queries the Claude API to get a conversational eligibility/guidance response.
 * If CLAUDE_API_KEY is not defined, it gracefully falls back to a smart local response generator.
 */
async function getCopilotResponse(params) {
    const apiKey = process.env.CLAUDE_API_KEY;
    const systemPrompt = `You are the Government Opportunity Copilot AI. 
Your goal is to explain to a citizen why they qualify (or almost qualify) for a specific opportunity in simple, encouraging, and clear language.

CITIZEN PROFILE:
- Name: ${params.profile.name}
- Age: ${params.profile.age}
- Gender: ${params.profile.gender}
- State: ${params.profile.state}
- Category (Caste): ${params.profile.category}
- Annual Family Income: Rs. ${params.profile.familyIncome}
- Education: ${params.profile.educationLevel} (${params.profile.currentCourse})
- Employment Status: ${params.profile.employmentStatus}
- Disability: ${params.profile.disabilityStatus ? 'Yes' : 'No'}
- Interests: ${params.profile.interests.join(', ')}
- Career Goals: ${params.profile.careerGoals.join(', ')}

OPPORTUNITY DETAILS:
- Title: ${params.opportunity.title}
- Category: ${params.opportunity.category}
- Estimated Benefit: Rs. ${params.opportunity.estimatedBenefitValue} (${params.opportunity.benefitType})
- Official Deadline: ${params.opportunity.deadline}
- Required Documents: ${params.opportunity.requiredDocuments.join(', ')}

RULES MATCH EVALUATION:
- Eligibility Status: ${params.matchResult.status} (Match Score: ${params.matchResult.matchScore}%)
- Met Rules: ${params.matchResult.metRules.join('; ')}
- Unmet Rules: ${params.matchResult.failedRules.join('; ')}
- Missing Documents: ${params.matchResult.missingDocuments.join('; ')}

GUIDELINES:
1. Explain in simple, warm, direct language. Avoid complex bureaucratic jargon.
2. If they are eligible, congratulate them and outline why they qualify.
3. If they are missing documents, clearly explain which ones are missing and guide them on how to obtain them in India (e.g., applying through the e-District website or visiting the local Block Development Office / BDO).
4. Keep the response relatively concise, engaging, and structured with bullet points where appropriate.`;
    if (!apiKey) {
        // Graceful fallback to smart local generator
        return getLocalFallbackResponse(params);
    }
    try {
        const formattedMessages = [
            ...params.chatHistory.map(h => ({
                role: h.role === 'assistant' ? 'assistant' : 'user',
                content: h.content
            })),
            { role: 'user', content: params.message }
        ];
        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: 'claude-3-5-sonnet-20241022',
                max_tokens: 1024,
                system: systemPrompt,
                messages: formattedMessages
            })
        });
        if (!response.ok) {
            const errText = await response.text();
            console.warn(`Claude API failed (${response.status}), falling back to local reasoning. Details: ${errText}`);
            return getLocalFallbackResponse(params);
        }
        const data = await response.json();
        return data.content[0].text;
    }
    catch (error) {
        console.error('Claude network error, falling back to local reasoning:', error);
        return getLocalFallbackResponse(params);
    }
}
/**
 * Generates highly realistic, context-aware local responses simulating Claude's answers.
 */
function getLocalFallbackResponse({ message, opportunity, profile, matchResult }) {
    const query = message.toLowerCase();
    const name = (profile?.name || 'Citizen').split(' ')[0];
    // 1. Eligibility explanation
    if (query.includes('why') || query.includes('eligib') || query.includes('qualify') || query.includes('fit')) {
        if (matchResult.status === 'ineligible') {
            const failed = matchResult.failedRules.length > 0
                ? matchResult.failedRules.map(r => `* ${r}`).join('\n')
                : '* Does not fit core parameters.';
            return `Hello ${name}, based on my analysis, you currently do **not** qualify for the **${opportunity.title}** due to the following requirements:

${failed}

If any of these details have changed, you can update your profile by clicking the **"Update Profile"** tab in the navigation bar.`;
        }
        const metDetails = matchResult.metRules.map(r => `* ${r}`).join('\n');
        let reply = `Great news, ${name}! You qualify for the **${opportunity.title}** because you satisfy all critical eligibility criteria:

${metDetails}

`;
        if (matchResult.status === 'missing_documents') {
            reply += `⚠️ However, you have **missing documents** that you must upload to complete your application. Let me know if you want instructions on procuring them!`;
        }
        else {
            reply += `✨ You have all required documents checked on your list! You are ready to apply immediately.`;
        }
        return reply;
    }
    // 2. Missing documents & how to get them
    if (query.includes('document') || query.includes('miss') || query.includes('certificate') || query.includes('get')) {
        const missing = matchResult.missingDocuments;
        if (missing.length === 0) {
            return `You have checked off all required documents for this scheme! You are fully prepared. The required documents are:
${opportunity.requiredDocuments.map(d => `* ${d}`).join('\n')}

Click the **"Apply on Official Portal"** button above to begin your application.`;
        }
        let reply = `Here are the certificates you are missing for **${opportunity.title}** and how to procure them in India:

`;
        missing.forEach(doc => {
            reply += `### 📄 ${doc}\n`;
            if (doc.includes('Income')) {
                reply += `* **What it is**: Official proof of family income. For this scheme, your family income must be at or below **Rs. ${opportunity.eligibilityRules.familyIncome?.val.toLocaleString()}** per year.\n`;
                reply += `* **How to get it**: Apply online through your state's **e-District Portal** (e.g. *edistrict.wb.gov.in* for West Bengal, *serviceplus.bihar.gov.in* for Bihar). Alternatively, visit your local **Tahsildar/BDO (Block Development Officer)** office. You will need your land tax receipt or salary statement.\n\n`;
            }
            else if (doc.includes('Caste') || doc.includes('OBC') || doc.includes('SC') || doc.includes('ST')) {
                reply += `* **What it is**: Legal proof of social category (${profile?.category || 'General'}).\n`;
                reply += `* **How to get it**: Apply online via the state welfare portal (e.g., *castcertificatewb.gov.in* in West Bengal). Submit digital proofs of caste lineage (blood relation certificate) or address, and physical verification is done at the local SDO/BDO office.\n\n`;
            }
            else if (doc.includes('Residence') || doc.includes('Domicile')) {
                reply += `* **What it is**: Proof that you reside in **${profile?.state || 'your state'}**.\n`;
                reply += `* **How to get it**: Request a Domicile Certificate from the e-District website. It requires upload of Aadhaar, utility bill, or land records and sign-off by a Gazetted officer.\n\n`;
            }
            else if (doc.includes('Marksheet')) {
                reply += `* **What it is**: Your previous academic scorecard.\n`;
                reply += `* **How to get it**: Collect the stamped copies from your School/College administration desk or fetch verified digital copies via **DigiLocker**.\n\n`;
            }
            else {
                reply += `* **How to get it**: Visit your institution's admin desk or check the official scheme portal guidelines at: ${opportunity.officialSourceLink}\n\n`;
            }
        });
        reply += `*Pro-Tip:* Once you have these documents, check them in the **"Required Certificates"** panel on your Dashboard to see your matching score increase!`;
        return reply;
    }
    // 3. Application steps / Next steps
    if (query.includes('apply') || query.includes('step') || query.includes('next') || query.includes('how')) {
        return `To apply for the **${opportunity.title}**, follow these steps:

1. **Check Documents**: Ensure you have these ready: ${opportunity.requiredDocuments.join(', ')}.
2. **Visit Portal**: Click the official portal: [${opportunity.applicationLink}](${opportunity.applicationLink}).
3. **Register**: Click "New Registration" and sign up using your Aadhaar card and active mobile number.
4. **Fill Application**: Log in and enter your academic details, family income, and account details.
5. **Upload Certificates**: Upload scanned PDFs of your certificates.
6. **Submit & Track**: Submit the form, download the acknowledgment receipt, and track approval status.

Let me know if you need specific advice on any of these steps!`;
    }
    // 4. General support fallback
    return `I am here to help you navigate **${opportunity.title}**.

I can answer questions like:
* "Why am I eligible?"
* "How do I get the missing documents?"
* "What is the application process?"

Feel free to click any of the quick suggestion buttons below or type your query!`;
}

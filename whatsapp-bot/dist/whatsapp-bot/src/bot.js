import { evaluateEligibility } from '../../src/lib/engine';
import { getOrCreateWhatsAppUser, updateWhatsAppUser, completeWhatsAppOnboarding, getOpportunities, getUserDocumentStatus, updateUserDocumentStatus, logUserActivity, supabase, isOfflineMode } from './db';
import { mapProfileFromDb } from './mappers';
const STATES_IN = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat',
    'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
    'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
    'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
    'Uttarakhand', 'West Bengal', 'Delhi', 'Jammu & Kashmir', 'Ladakh', 'Puducherry'
];
const ONBOARDING_EDUCATION_OPTIONS = [
    'School',
    'Diploma',
    'Undergraduate',
    'Postgraduate',
    'PhD'
];
const ONBOARDING_CATEGORY_OPTIONS = [
    'General',
    'OBC',
    'SC',
    'ST',
    'EWS'
];
/**
 * Parses Indian State names.
 */
function parseState(input) {
    const clean = input.trim().toLowerCase();
    const found = STATES_IN.find(s => s.toLowerCase() === clean || s.toLowerCase().includes(clean));
    return found || null;
}
/**
 * Validates and parses selection (matches option index or exact string).
 */
function parseSelection(input, options) {
    const clean = input.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    // Try matching numeric index (1 to length)
    const num = parseInt(clean, 10);
    if (!isNaN(num) && num >= 1 && num <= options.length) {
        return options[num - 1];
    }
    // Try matching text
    const found = options.find(opt => opt.toLowerCase().replace(/[^a-z0-9]/g, '') === clean || clean.includes(opt.toLowerCase().replace(/[^a-z0-9]/g, '')));
    return found || null;
}
/**
 * Maps onboarding education to eligibility engine expected values.
 */
function mapEducationForEngine(level, age) {
    if (level === 'School') {
        if (age <= 14)
            return 'Class 8';
        if (age <= 16)
            return 'Class 10';
        return 'Class 12';
    }
    return level;
}
/**
 * Formats a currency value to Indian Rupees.
 */
export function formatINR(value) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
    }).format(value);
}
/**
 * Maps engine status to WhatsApp badges.
 */
export function getStatusBadge(status) {
    switch (status) {
        case 'eligible':
            return '✅ Eligible';
        case 'missing_documents':
        case 'nearly_eligible':
            return '🟡 Missing Documents';
        case 'profile_incomplete':
            return '🔵 Profile Incomplete';
        default:
            return '❌ Not Eligible';
    }
}
/**
 * Main chatbot handler.
 */
export async function handleWhatsAppMessage(senderPhone, messageText, metaUserName) {
    const user = await getOrCreateWhatsAppUser(senderPhone);
    const text = messageText.trim();
    const lowerText = text.toLowerCase();
    // Audit Log: Message Received
    await logUserActivity(senderPhone, 'message_received', { text });
    // 1. Process Core Reset command at any time
    if (lowerText === 'reset' && user.step > 0) {
        await updateWhatsAppUser(senderPhone, { step: 0, temp_profile: {} });
        await logUserActivity(senderPhone, 'command_executed', { command: 'reset' });
        return `🔄 Profile reset successful.\n\n👋 Welcome to Opportunity Copilot India.\n\nI can help you discover scholarships, grants, and government benefits you may qualify for.\n\nLet's start with a few quick questions.\n\n1️⃣ Which State or Union Territory do you reside in? (e.g. West Bengal, Karnataka, Delhi)`;
    }
    // 2. If onboarding is complete (Step 6), evaluate commands or menu
    if (user.step === 6) {
        return await handleCommands(senderPhone, user, text);
    }
    // 3. Conversational Onboarding State Machine
    switch (user.step) {
        case 0:
            // Initialize onboarding
            const welcomeName = metaUserName || 'Citizen';
            await updateWhatsAppUser(senderPhone, {
                step: 1,
                temp_profile: { ...user.temp_profile, name: welcomeName }
            });
            return `👋 Welcome to Opportunity Copilot India.

I can help you discover scholarships, grants, and government benefits you may qualify for.

Let's start with a few quick questions.

1️⃣ Which State or Union Territory do you reside in? (e.g. West Bengal, Karnataka, Delhi)`;
        case 1: {
            // Parse and Save State
            const state = parseState(text);
            if (!state) {
                return `❌ State not recognized. Please reply with a valid Indian State or Union Territory (e.g. West Bengal, Karnataka, Maharashtra):`;
            }
            await updateWhatsAppUser(senderPhone, {
                step: 2,
                temp_profile: { ...user.temp_profile, state }
            });
            return `📍 State set to *${state}*.\n\n2️⃣ What is your age in years? (e.g. 19)`;
        }
        case 2: {
            // Parse and Save Age
            const age = parseInt(text.replace(/[^0-9]/g, ''), 10);
            if (isNaN(age) || age <= 0 || age > 120) {
                return `❌ Invalid age. Please enter a valid age in years (e.g. 18):`;
            }
            await updateWhatsAppUser(senderPhone, {
                step: 3,
                temp_profile: { ...user.temp_profile, age }
            });
            return `🎂 Age set to *${age}*.\n\n3️⃣ What is your highest education level completed or active?\nSelect option number:\n\n1️⃣ School\n2️⃣ Diploma\n3️⃣ Undergraduate\n4️⃣ Postgraduate\n5️⃣ PhD`;
        }
        case 3: {
            // Parse and Save Education
            const edu = parseSelection(text, ONBOARDING_EDUCATION_OPTIONS);
            if (!edu) {
                return `❌ Please choose a valid education option number (1-5):\n\n1️⃣ School\n2️⃣ Diploma\n3️⃣ Undergraduate\n4️⃣ Postgraduate\n5️⃣ PhD`;
            }
            await updateWhatsAppUser(senderPhone, {
                step: 4,
                temp_profile: { ...user.temp_profile, educationLevel: edu }
            });
            return `🎓 Education set to *${edu}*.\n\n4️⃣ Which social category do you belong to? (Many schemes are category-specific)\nSelect option number:\n\n1️⃣ General\n2️⃣ OBC\n3️⃣ SC\n4️⃣ ST\n5️⃣ EWS`;
        }
        case 4: {
            // Parse and Save Category
            const cat = parseSelection(text, ONBOARDING_CATEGORY_OPTIONS);
            if (!cat) {
                return `❌ Please choose a valid category option number (1-5):\n\n1️⃣ General\n2️⃣ OBC\n3️⃣ SC\n4️⃣ ST\n5️⃣ EWS`;
            }
            await updateWhatsAppUser(senderPhone, {
                step: 5,
                temp_profile: { ...user.temp_profile, category: cat }
            });
            return `👥 Category set to *${cat}*.\n\n5️⃣ Finally, what is your annual family income in Rupees? (e.g. 250000)`;
        }
        case 5: {
            // Parse Family Income and Complete Onboarding
            const income = parseFloat(text.replace(/[^0-9.]/g, ''));
            if (isNaN(income) || income < 0) {
                return `❌ Please enter a valid annual family income in Rupees (e.g. 150000):`;
            }
            const tempProfile = user.temp_profile;
            const finalProfile = {
                name: tempProfile.name || 'Citizen',
                age: tempProfile.age || 20,
                gender: 'Other', // default
                state: tempProfile.state || 'General',
                district: 'General', // default
                educationLevel: mapEducationForEngine(tempProfile.educationLevel || 'Undergraduate', tempProfile.age || 20),
                currentCourse: 'None',
                institutionType: 'None',
                category: tempProfile.category || 'General',
                familyIncome: income,
                employmentStatus: 'Student',
                disabilityStatus: false,
                interests: [],
                careerGoals: []
            };
            // Complete Onboarding: Programmatically create Auth User + Profile in DB
            await completeWhatsAppOnboarding(senderPhone, finalProfile);
            await logUserActivity(senderPhone, 'onboarding_completed', { profile: finalProfile });
            // Match immediately for quick 60-seconds feedback
            const opportunities = await getOpportunities();
            let totalEligibleValue = 0;
            let eligibleCount = 0;
            opportunities.forEach((opp) => {
                const result = evaluateEligibility(finalProfile, opp, []);
                if (result.status === 'eligible' || result.status === 'missing_documents') {
                    totalEligibleValue += opp.estimatedBenefitValue;
                    eligibleCount++;
                }
            });
            return `🎉 Onboarding Complete! Profile verified successfully.\n\n` +
                `Here is your matching summary:\n` +
                `💰 *Total Benefits Matched:* ${formatINR(totalEligibleValue)} across ${eligibleCount} opportunities.\n\n` +
                `Type *health* to view document checklist & unlock locked benefits, or *benefits* to see the full list of matches. Type *help* to see all commands!`;
        }
        default:
            await updateWhatsAppUser(senderPhone, { step: 0, temp_profile: {} });
            return `❌ An error occurred. Let's restart.\n\n👋 Welcome to Opportunity Copilot India.`;
    }
}
/**
 * Command Processor Router for Onboarded Users.
 */
async function handleCommands(senderPhone, user, text) {
    const clean = text.trim();
    const cmd = clean.toLowerCase();
    await logUserActivity(senderPhone, 'command_executed', { command: cmd });
    // 1. "hi" / "hello" Greeting Command
    if (cmd === 'hi' || cmd === 'hello' || cmd === 'start') {
        return `👋 Welcome to Opportunity Copilot India.\n\n` +
            `Use these commands to discover eligible benefits and jobs:\n\n` +
            `💰 *opportunities* / *benefits* - List all matching opportunities\n` +
            `💼 *jobs* - List eligible government jobs\n` +
            `🏛 *schemes* - List eligible welfare schemes & subsidies\n` +
            `🎓 *scholarships* - List matching scholarships & fellowships\n` +
            `📊 *health* - Completeness and missing certificates checklist\n` +
            `📅 *deadlines* - Application deadlines of matched opportunities\n` +
            `📁 *documents* - Toggle document availability checklist\n` +
            `👤 *profile* - View current details or reset profile\n` +
            `ℹ️ *help* - Display this commands menu`;
    }
    // 2. Fetch Profile details to support other commands
    const opportunities = await getOpportunities();
    let dbProfile = null;
    if (!isOfflineMode && supabase) {
        try {
            const { data } = await supabase.from('profiles').select('*').eq('id', user.profile_id).single();
            dbProfile = data;
        }
        catch (err) {
            console.warn('Failed to query profiles:', err);
        }
    }
    const profile = dbProfile
        ? mapProfileFromDb(dbProfile)
        : {
            name: user.temp_profile.name || 'Citizen',
            age: user.temp_profile.age || 20,
            gender: 'Other',
            state: user.temp_profile.state || 'General',
            district: 'General',
            educationLevel: mapEducationForEngine(user.temp_profile.educationLevel || 'Undergraduate', user.temp_profile.age || 20),
            currentCourse: 'None',
            institutionType: 'None',
            category: user.temp_profile.category || 'General',
            familyIncome: user.temp_profile.familyIncome || 0,
            employmentStatus: 'Student',
            disabilityStatus: false,
            interests: [],
            careerGoals: []
        };
    // Fetch verified user documents from database
    const userDocs = await getUserDocumentStatus(senderPhone);
    const availableDocs = userDocs.filter(d => d.is_available).map(d => d.document_type);
    // 3. "benefits" / "money" / "opportunities" / "jobs" / "schemes" / "scholarships" Commands
    if (cmd === 'benefits' ||
        cmd === 'money' ||
        cmd === 'opportunities' ||
        cmd === 'jobs' ||
        cmd === 'schemes' ||
        cmd === 'scholarships') {
        let matches = [];
        let totalEligibleValue = 0;
        opportunities.forEach((opp) => {
            const res = evaluateEligibility(profile, opp, availableDocs);
            if (res.status === 'eligible' || res.status === 'missing_documents') {
                let include = true;
                if (cmd === 'jobs') {
                    include = opp.category === 'Government Job';
                }
                else if (cmd === 'schemes') {
                    include = ['Government Scheme', 'Pension Scheme', 'Skill Program', 'Subsidy'].includes(opp.category);
                }
                else if (cmd === 'scholarships') {
                    include = ['Scholarship', 'Fellowship'].includes(opp.category);
                }
                if (include) {
                    matches.push({
                        title: opp.title,
                        value: opp.estimatedBenefitValue,
                        status: getStatusBadge(res.status),
                        category: opp.category
                    });
                    totalEligibleValue += opp.estimatedBenefitValue;
                }
            }
        });
        const categoryLabel = cmd === 'jobs' ? '💼 Government Jobs' :
            cmd === 'schemes' ? '🏛 Government Schemes' :
                cmd === 'scholarships' ? '🎓 Scholarships & Fellowships' :
                    '💰 Potential Benefits Available';
        if (matches.length === 0) {
            return `${categoryLabel}\n\n₹0\nAcross 0 Opportunities\n\nNo matching eligible opportunities found for your profile at this moment. You can type *profile* to reset and update your criteria!`;
        }
        let response = `${categoryLabel}\n\n${formatINR(totalEligibleValue)}\nAcross ${matches.length} Opportunities\n`;
        matches.forEach((m, idx) => {
            response += `\n${idx + 1}. ${m.title}\n   ${formatINR(m.value)} [${m.status}] (${m.category})\n`;
        });
        return response;
    }
    // 4. "documents" Check/Toggle Command
    if (cmd.startsWith('documents') || cmd.startsWith('document') || cmd.startsWith('doc')) {
        // Check if toggling status (e.g. "doc toggle 1" or "upload 1")
        const args = cmd.split(' ');
        const toggleIdx = parseInt(args[args.length - 1], 10);
        // Extract all required documents across eligible/missing opportunities
        const requiredDocsSet = new Set();
        opportunities.forEach((opp) => {
            const res = evaluateEligibility(profile, opp, []);
            if (res.status === 'eligible' || res.status === 'missing_documents') {
                opp.requiredDocuments.forEach(d => requiredDocsSet.add(d));
            }
        });
        const docsList = Array.from(requiredDocsSet);
        if (docsList.length === 0) {
            return `📁 Required Documents Checklist:\n\nYou have no required documents. All opportunities are unlocked!`;
        }
        if (!isNaN(toggleIdx) && toggleIdx >= 1 && toggleIdx <= docsList.length) {
            const targetDoc = docsList[toggleIdx - 1];
            const currentlyAvail = availableDocs.includes(targetDoc);
            const newAvail = !currentlyAvail;
            await updateUserDocumentStatus(senderPhone, targetDoc, newAvail);
            await logUserActivity(senderPhone, 'command_executed', { subCommand: 'toggle_document', targetDoc, newAvail });
            return `✅ Marked "${targetDoc}" as ${newAvail ? 'Available' : 'Missing'}!\n\nYour profile health and eligibility match values have updated. Type *health* or *benefits* to see the changes.`;
        }
        let response = `📁 Required Documents Checklist:\n\n` +
            `Toggle availability status by typing "doc <number>" (e.g. *doc 1*):\n`;
        docsList.forEach((doc, idx) => {
            const isAvailable = availableDocs.includes(doc);
            response += `\n${idx + 1}. ${doc}: ${isAvailable ? '✅ Available' : '❌ Missing'}`;
        });
        return response;
    }
    // 5. "deadlines" Command
    if (cmd === 'deadlines' || cmd === 'deadline') {
        let activeDeadlines = [];
        opportunities.forEach((opp) => {
            const res = evaluateEligibility(profile, opp, availableDocs);
            if (res.status === 'eligible' || res.status === 'missing_documents') {
                const dDate = new Date(opp.deadline);
                const now = new Date();
                const diffTime = dDate.getTime() - now.getTime();
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                activeDeadlines.push({
                    title: opp.title,
                    date: dDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
                    daysLeft: diffDays,
                    url: opp.officialSourceLink
                });
            }
        });
        if (activeDeadlines.length === 0) {
            return `📅 Application Deadlines Calendar:\n\nNo application deadlines found for matched opportunities.`;
        }
        // Sort by proximity
        activeDeadlines.sort((a, b) => a.daysLeft - b.daysLeft);
        let response = `📅 Application Deadlines Calendar:\n`;
        activeDeadlines.forEach((item, idx) => {
            const statusIndicator = item.daysLeft <= 7 ? '⚠️ URGENT' : item.daysLeft <= 30 ? '⏳ Closing soon' : '🟢 Open';
            response += `\n${idx + 1}. ${item.title}\n   📅 ${item.date} (${item.daysLeft} days remaining) [${statusIndicator}]\n   🏛 Source Portal: ${item.url}\n`;
        });
        return response;
    }
    // 6. "health" Completeness Check Command
    if (cmd === 'health') {
        // Extract required docs
        const requiredDocsSet = new Set();
        let unlockedValue = 0;
        let lockedValue = 0;
        opportunities.forEach((opp) => {
            const res = evaluateEligibility(profile, opp, availableDocs);
            if (res.status === 'eligible') {
                unlockedValue += opp.estimatedBenefitValue;
            }
            else if (res.status === 'missing_documents') {
                lockedValue += opp.estimatedBenefitValue;
                opp.requiredDocuments.forEach(d => {
                    if (!availableDocs.includes(d)) {
                        requiredDocsSet.add(d);
                    }
                });
            }
        });
        const missingDocs = Array.from(requiredDocsSet);
        // Calculate score
        let completeness = 50; // Onboarding completed is 50% base
        const totalRequiredDocs = opportunities.reduce((acc, opp) => {
            const res = evaluateEligibility(profile, opp, []);
            if (res.status === 'eligible' || res.status === 'missing_documents') {
                opp.requiredDocuments.forEach(d => acc.add(d));
            }
            return acc;
        }, new Set()).size;
        if (totalRequiredDocs > 0) {
            const availableCount = totalRequiredDocs - missingDocs.length;
            completeness += Math.round((availableCount / totalRequiredDocs) * 50);
        }
        else {
            completeness = 100; // No documents required, so fully completed
        }
        let response = `📊 Profile Completion: ${completeness}%\n\n`;
        if (missingDocs.length > 0) {
            response += `Missing Certificates:\n`;
            missingDocs.forEach(d => {
                response += `❌ ${d}\n`;
            });
            response += `\nPotential Benefits Locked:\n${formatINR(lockedValue)}\n\n`;
            response += `💡 *Tip:* Upload these certificates or mark them available using the *documents* command to unlock these benefits!`;
        }
        else {
            response += `✨ Excellent! Your profile is 100% complete and you have unlocked all potential benefits:\n${formatINR(unlockedValue)}/year.`;
        }
        return response;
    }
    // 7. "profile" Command
    if (cmd === 'profile') {
        return `👤 Profile Details:\n\n` +
            `📍 *State:* ${profile.state}\n` +
            `🎂 *Age:* ${profile.age} years\n` +
            `🎓 *Education:* ${profile.educationLevel}\n` +
            `👥 *Category:* ${profile.category}\n` +
            `💵 *Family Income:* ${formatINR(profile.familyIncome)}/year\n\n` +
            `To reset your profile and start onboarding again, reply with *reset*.`;
    }
    // 8. "help" Command
    if (cmd === 'help') {
        return `ℹ️ Opportunity Copilot commands:\n\n` +
            `👉 *opportunities* / *benefits* : Show all matching opportunities.\n` +
            `👉 *jobs* : Show eligible government jobs.\n` +
            `👉 *schemes* : Show eligible schemes, subsidies, and pensions.\n` +
            `👉 *scholarships* : Show matching scholarships and fellowships.\n` +
            `👉 *health* : View profile completeness percentage, missing certificates, and locked benefits values.\n` +
            `👉 *deadlines* : Calendar of closing dates with remaining days.\n` +
            `👉 *documents* : List required certificates and toggle availability status.\n` +
            `👉 *profile* : View current details or reset profile.\n` +
            `👉 *reset* : Clear all profile values and restart onboarding.`;
    }
    // Default Fallback
    return `🤖 Option not recognized.\n\n` +
        `Reply with *help* to see the list of available commands, or *benefits* to see your matches.`;
}

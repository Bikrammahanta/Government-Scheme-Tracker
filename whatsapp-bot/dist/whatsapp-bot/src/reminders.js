import cron from 'node-cron';
import { supabase, getOpportunities, hasNotificationBeenSent, logNotification, getUserDocumentStatus, isOfflineMode } from './db';
import { sendWhatsAppMessage } from './index';
import { evaluateEligibility } from '../../src/lib/engine';
import { mapProfileFromDb } from './mappers';
import { formatINR } from './bot';
/**
 * 1. Checks for users stuck in onboarding (step 1-5) for > 24 hours
 * and sends them a gentle onboarding nudge. Deduplicated.
 */
export async function sendOnboardingReminders() {
    console.log('⏳ Running Onboarding Reminders Job...');
    const timeLimit = new Date();
    timeLimit.setHours(timeLimit.getHours() - 24);
    let stuckUsers = [];
    if (isOfflineMode) {
        // For testing/offline, mock users can be loaded. We can query whatsapp_users state table.
        // In db.ts, mockUsers is encapsulated. We can query them via supabase if online, or handle mock fallbacks.
        // Let's query supabase which handles mock fallback inside it if offline.
        // Wait, since db.ts doesn't expose listUsers, let's fetch from public.whatsapp_users if online,
        // or if offline, we can mock a list of stuck users.
        stuckUsers = [];
    }
    else {
        try {
            const { data, error } = await supabase
                .from('whatsapp_users')
                .select('*')
                .gt('step', 0)
                .lt('step', 6)
                .lt('last_message_at', timeLimit.toISOString());
            if (!error && data)
                stuckUsers = data;
        }
        catch (err) {
            console.warn('Failed to fetch stuck users for onboarding reminder:', err);
        }
    }
    for (const user of stuckUsers) {
        const alreadyNudged = await hasNotificationBeenSent(user.phone_number, 'onboarding_nudge');
        if (alreadyNudged) {
            console.log(`[Reminders]: User ${user.phone_number} already received onboarding nudge. Skipping.`);
            continue;
        }
        const name = user.temp_profile?.name || 'Citizen';
        const nudgeMsg = `👋 Hi ${name}! It looks like you didn't finish setting up your profile to discover scholarships, grants, and government benefits you qualify for.\n\nLet's finish the remaining questions and unlock your matches! Reply with any text to resume. 🇮🇳`;
        console.log(`[Reminders]: Dispatching onboarding nudge to ${user.phone_number}`);
        await sendWhatsAppMessage(user.phone_number, nudgeMsg);
        await logNotification(user.phone_number, 'onboarding_nudge');
    }
}
/**
 * 2. Checks matched schemes for completed users and sends:
 * - `deadline_reminder` (expiring in 2-7 days)
 * - `expiring_opportunity` (expiring in <= 24 hours)
 * - `new_matches` (matched but never notified)
 */
export async function sendOpportunityReminders() {
    console.log('⏳ Running Opportunity Matches & Deadlines Reminders Job...');
    // 1. Fetch completed users
    let completedUsers = [];
    if (!isOfflineMode) {
        try {
            const { data, error } = await supabase
                .from('whatsapp_users')
                .select('*, profiles(*)')
                .eq('step', 6);
            if (!error && data)
                completedUsers = data;
        }
        catch (err) {
            console.warn('Failed to fetch completed users:', err);
        }
    }
    if (completedUsers.length === 0) {
        console.log('[Reminders]: No registered completed profiles found.');
        return;
    }
    // 2. Fetch all opportunities
    const opportunities = await getOpportunities();
    if (opportunities.length === 0)
        return;
    const now = new Date();
    for (const user of completedUsers) {
        if (!user.profiles)
            continue;
        const profile = mapProfileFromDb(user.profiles);
        const userDocs = await getUserDocumentStatus(user.phone_number);
        const availableDocs = userDocs.filter(d => d.is_available).map(d => d.document_type);
        for (const opp of opportunities) {
            const evalResult = evaluateEligibility(profile, opp, availableDocs);
            const isMatched = evalResult.status === 'eligible' || evalResult.status === 'missing_documents';
            if (!isMatched)
                continue;
            const deadlineDate = new Date(opp.deadline);
            const diffTime = deadlineDate.getTime() - now.getTime();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            // Alert A: Expiring Opportunity (Closing in <= 24 hours)
            if (diffDays > 0 && diffDays <= 1) {
                const alreadySent = await hasNotificationBeenSent(user.phone_number, 'expiring_opportunity', opp.slug);
                if (!alreadySent) {
                    const alertMsg = `⚠️ *URGENT REMINDER!* The scheme *"${opp.title}"* is closing in less than 24 hours!\n\n` +
                        `💰 Value: *${formatINR(opp.estimatedBenefitValue)}*\n` +
                        `🔗 Apply now: ${opp.applicationLink}\n\n` +
                        `Don't miss out on this benefit.`;
                    console.log(`[Reminders]: Sending 24h expiration warning to ${user.phone_number} for ${opp.slug}`);
                    await sendWhatsAppMessage(user.phone_number, alertMsg);
                    await logNotification(user.phone_number, 'expiring_opportunity', opp.slug);
                    continue; // skip other alerts for this opp
                }
            }
            // Alert B: Deadline Reminder (Closing in 2 to 7 days)
            if (diffDays > 1 && diffDays <= 7) {
                const alreadySent = await hasNotificationBeenSent(user.phone_number, 'deadline_reminder', opp.slug);
                if (!alreadySent) {
                    const alertMsg = `⏰ *Deadline Alert:* The opportunity *"${opp.title}"* you qualify for is closing in *${diffDays} days*!\n\n` +
                        `💰 Estimated Value: *${formatINR(opp.estimatedBenefitValue)}*\n` +
                        `🔗 Official Link: ${opp.applicationLink}\n\n` +
                        `Type *deadlines* to view all closing schemes.`;
                    console.log(`[Reminders]: Sending deadline warning to ${user.phone_number} for ${opp.slug}`);
                    await sendWhatsAppMessage(user.phone_number, alertMsg);
                    await logNotification(user.phone_number, 'deadline_reminder', opp.slug);
                    continue;
                }
            }
            // Alert C: New Matches (Matched, but never notified of this opportunity before)
            const alreadyNotifiedMatch = await hasNotificationBeenSent(user.phone_number, 'new_matches', opp.slug);
            if (!alreadyNotifiedMatch) {
                const alertMsg = `🎉 *New Match Found!* We discovered a new opportunity you may qualify for:\n\n` +
                    `🌟 *${opp.title}*\n` +
                    `• Value: *${formatINR(opp.estimatedBenefitValue)}*\n` +
                    `• Status: *${evalResult.status === 'eligible' ? '✅ Eligible' : '🟡 Missing Documents'}*\n` +
                    `• Source: ${opp.sourceName || opp.source}\n\n` +
                    `Type *benefits* to view application details!`;
                console.log(`[Reminders]: Sending new match alert to ${user.phone_number} for ${opp.slug}`);
                await sendWhatsAppMessage(user.phone_number, alertMsg);
                await logNotification(user.phone_number, 'new_matches', opp.slug);
            }
        }
    }
}
/**
 * Initializes automated reminders daily cron schedules.
 */
export function initRemindersCron() {
    // Onboarding stuck reminders check - daily at 9:00 AM
    cron.schedule('0 9 * * *', async () => {
        try {
            await sendOnboardingReminders();
        }
        catch (err) {
            console.error('Error in onboarding reminders cron:', err);
        }
    });
    // Opportunity matches and deadlines check - daily at 10:00 AM
    cron.schedule('0 10 * * *', async () => {
        try {
            await sendOpportunityReminders();
        }
        catch (err) {
            console.error('Error in opportunity reminders cron:', err);
        }
    });
    console.log('📅 Upgraded Reminder background cron schedules initialized.');
}
// Standalone execution entry point
if (process.argv[1] && process.argv[1].endsWith('reminders.ts')) {
    (async () => {
        try {
            await sendOnboardingReminders();
            await sendOpportunityReminders();
            process.exit(0);
        }
        catch (err) {
            console.error('Manual reminders execution failed:', err);
            process.exit(1);
        }
    })();
}

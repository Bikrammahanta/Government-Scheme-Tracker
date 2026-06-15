import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { mockOpportunities } from '../../src/lib/mock-data';
import { mapProfileToDb, mapOpportunityFromDb } from './mappers';
dotenv.config();
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
// Determine if we should run in offline / dry-run mode
export const isOfflineMode = !supabaseUrl || !supabaseServiceRoleKey;
if (isOfflineMode) {
    console.warn('⚠️ WARNING: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing. Bot will run in OFFLINE/IN-MEMORY mock mode.');
}
// Create the Supabase client if credentials exist, otherwise initialize dummy client (which won't be called in offline mode)
export const supabase = !isOfflineMode
    ? createClient(supabaseUrl, supabaseServiceRoleKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false
        }
    })
    : null;
// ==========================================
// IN-MEMORY FALLBACK STORES FOR OFFLINE MODE
// ==========================================
const mockUsers = new Map();
const mockProfiles = new Map();
const mockSavedOpps = new Map(); // phone -> set of slugs
const mockDocStatus = new Map(); // phone -> (doc_type -> available)
const mockNotificationsLog = [];
const mockActivityLogs = [];
let mockOpportunitiesList = mockOpportunities.map(opp => ({
    ...opp,
    sourceName: opp.source || 'Government of India',
    sourceUrl: opp.officialSourceLink || 'https://scholarships.gov.in/',
    sourceLastVerified: new Date().toISOString()
}));
// ==========================================
// 1. WhatsApp User Conversational State
// ==========================================
export async function getOrCreateWhatsAppUser(phoneNumber) {
    if (isOfflineMode) {
        let user = mockUsers.get(phoneNumber);
        if (!user) {
            user = {
                phone_number: phoneNumber,
                step: 0,
                temp_profile: {},
                profile_id: null,
                last_message_at: new Date().toISOString()
            };
            mockUsers.set(phoneNumber, user);
        }
        return { ...user };
    }
    try {
        const { data, error } = await supabase
            .from('whatsapp_users')
            .select('*')
            .eq('phone_number', phoneNumber)
            .single();
        if (error && error.code === 'PGRST116') {
            // Row not found, create a new default one
            const newUser = {
                phone_number: phoneNumber,
                step: 0,
                temp_profile: {},
                profile_id: null,
                last_message_at: new Date().toISOString()
            };
            const { error: insertError } = await supabase
                .from('whatsapp_users')
                .insert(newUser);
            if (insertError) {
                console.error('Error creating new WhatsApp user state:', insertError);
                throw insertError;
            }
            return newUser;
        }
        else if (error) {
            console.error('Error fetching WhatsApp user state:', error);
            throw error;
        }
        return {
            phone_number: data.phone_number,
            step: data.step,
            temp_profile: data.temp_profile || {},
            profile_id: data.profile_id,
            last_message_at: data.last_message_at
        };
    }
    catch (err) {
        console.error('Supabase getOrCreateWhatsAppUser failed, falling back to mock:', err);
        // Dynamic fallback
        let user = mockUsers.get(phoneNumber);
        if (!user) {
            user = { phone_number: phoneNumber, step: 0, temp_profile: {}, profile_id: null, last_message_at: new Date().toISOString() };
            mockUsers.set(phoneNumber, user);
        }
        return user;
    }
}
export async function updateWhatsAppUser(phoneNumber, updates) {
    const timestamp = new Date().toISOString();
    if (isOfflineMode) {
        const user = mockUsers.get(phoneNumber);
        if (user) {
            Object.assign(user, updates, { last_message_at: timestamp });
        }
        return;
    }
    try {
        const dbUpdates = { ...updates, last_message_at: timestamp };
        const { error } = await supabase
            .from('whatsapp_users')
            .update(dbUpdates)
            .eq('phone_number', phoneNumber);
        if (error) {
            console.error(`Error updating WhatsApp user state for ${phoneNumber}:`, error);
            throw error;
        }
    }
    catch (err) {
        console.error('Supabase updateWhatsAppUser failed, falling back to mock:', err);
        const user = mockUsers.get(phoneNumber);
        if (user) {
            Object.assign(user, updates, { last_message_at: timestamp });
        }
    }
}
// ==========================================
// 2. Onboarding Completion & Linkages
// ==========================================
export async function completeWhatsAppOnboarding(phoneNumber, profileData) {
    if (isOfflineMode) {
        const mockUserId = `mock-uuid-${phoneNumber}`;
        mockProfiles.set(mockUserId, { id: mockUserId, ...mapProfileToDb(profileData) });
        await updateWhatsAppUser(phoneNumber, {
            profile_id: mockUserId,
            step: 6
        });
        return mockUserId;
    }
    try {
        // 1. Check if auth user already exists in auth.users by phone
        let userId = '';
        const targetPhone = phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`;
        try {
            const { data: userList, error: listError } = await supabase.auth.admin.listUsers();
            if (!listError && userList?.users) {
                const existingUser = userList.users.find((u) => u.phone === targetPhone || u.phone === phoneNumber);
                if (existingUser) {
                    userId = existingUser.id;
                }
            }
        }
        catch (err) {
            console.warn('Failed to check user list, attempting direct creation.', err);
        }
        // 2. If no user exists, create one via Admin API
        if (!userId) {
            const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
                phone: targetPhone,
                phone_confirm: true,
                user_metadata: { name: profileData.name, source: 'whatsapp_bot' }
            });
            if (createError) {
                console.error('Error programmatically creating Auth user:', createError);
                throw createError;
            }
            userId = newUser.user.id;
        }
        // 3. Upsert the profile in public.profiles using the Auth user UUID
        const dbProfile = {
            id: userId,
            ...mapProfileToDb(profileData),
            updated_at: new Date().toISOString()
        };
        const { error: profileError } = await supabase
            .from('profiles')
            .upsert(dbProfile);
        if (profileError) {
            console.error(`Error saving profile for ${profileData.name} (${userId}):`, profileError);
            throw profileError;
        }
        // 4. Link the profile to the WhatsApp user record
        await updateWhatsAppUser(phoneNumber, {
            profile_id: userId,
            step: 6
        });
        return userId;
    }
    catch (err) {
        console.error('Supabase completeWhatsAppOnboarding failed, falling back to mock:', err);
        const mockUserId = `mock-uuid-${phoneNumber}`;
        mockProfiles.set(mockUserId, { id: mockUserId, ...mapProfileToDb(profileData) });
        await updateWhatsAppUser(phoneNumber, {
            profile_id: mockUserId,
            step: 6
        });
        return mockUserId;
    }
}
// ==========================================
// 3. Opportunities List (Read / Write / Delete)
// ==========================================
export async function getOpportunities() {
    if (isOfflineMode) {
        return [...mockOpportunitiesList];
    }
    try {
        const { data, error } = await supabase
            .from('opportunities')
            .select('*');
        if (error) {
            console.error('Error fetching opportunities from Supabase:', error);
            return mockOpportunitiesList;
        }
        return (data || []).map(mapOpportunityFromDb);
    }
    catch (err) {
        console.error('Supabase getOpportunities failed, falling back to mock:', err);
        return mockOpportunitiesList;
    }
}
export async function addOpportunity(opp) {
    const dbOpp = {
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
        source_name: opp.sourceName || opp.source || 'Government of India',
        source_url: opp.sourceUrl || opp.officialSourceLink || 'https://scholarships.gov.in/',
        source_last_verified: opp.sourceLastVerified || new Date().toISOString()
    };
    if (isOfflineMode) {
        // Check conflict
        const idx = mockOpportunitiesList.findIndex(o => o.slug === opp.slug);
        if (idx !== -1) {
            mockOpportunitiesList[idx] = opp;
        }
        else {
            mockOpportunitiesList.push(opp);
        }
        return;
    }
    try {
        const { error } = await supabase
            .from('opportunities')
            .upsert(dbOpp, { onConflict: 'slug' });
        if (error) {
            console.error(`Error saving opportunity:`, error);
            throw error;
        }
    }
    catch (err) {
        console.error('Supabase addOpportunity failed, applying locally:', err);
        const idx = mockOpportunitiesList.findIndex(o => o.slug === opp.slug);
        if (idx !== -1) {
            mockOpportunitiesList[idx] = opp;
        }
        else {
            mockOpportunitiesList.push(opp);
        }
    }
}
export async function deleteOpportunity(slug) {
    if (isOfflineMode) {
        mockOpportunitiesList = mockOpportunitiesList.filter(o => o.slug !== slug);
        return;
    }
    try {
        const { error } = await supabase
            .from('opportunities')
            .delete()
            .eq('slug', slug);
        if (error) {
            console.error(`Error deleting opportunity:`, error);
            throw error;
        }
    }
    catch (err) {
        console.error('Supabase deleteOpportunity failed, applying locally:', err);
        mockOpportunitiesList = mockOpportunitiesList.filter(o => o.slug !== slug);
    }
}
// ==========================================
// 4. Saved Opportunities (Bookmarks)
// ==========================================
export async function getSavedOpportunities(phoneNumber) {
    if (isOfflineMode) {
        const saved = mockSavedOpps.get(phoneNumber);
        return saved ? Array.from(saved) : [];
    }
    try {
        const { data, error } = await supabase
            .from('user_saved_opportunities')
            .select('opportunity_slug')
            .eq('phone_number', phoneNumber);
        if (error)
            throw error;
        return (data || []).map((row) => row.opportunity_slug);
    }
    catch (err) {
        console.error('Supabase getSavedOpportunities failed, falling back to mock:', err);
        const saved = mockSavedOpps.get(phoneNumber);
        return saved ? Array.from(saved) : [];
    }
}
export async function saveOpportunity(phoneNumber, slug) {
    if (isOfflineMode) {
        let saved = mockSavedOpps.get(phoneNumber);
        if (!saved) {
            saved = new Set();
            mockSavedOpps.set(phoneNumber, saved);
        }
        saved.add(slug);
        return;
    }
    try {
        const { error } = await supabase
            .from('user_saved_opportunities')
            .upsert({ phone_number: phoneNumber, opportunity_slug: slug }, { onConflict: 'phone_number,opportunity_slug' });
        if (error)
            throw error;
    }
    catch (err) {
        console.error('Supabase saveOpportunity failed, falling back to mock:', err);
        let saved = mockSavedOpps.get(phoneNumber);
        if (!saved) {
            saved = new Set();
            mockSavedOpps.set(phoneNumber, saved);
        }
        saved.add(slug);
    }
}
export async function unsaveOpportunity(phoneNumber, slug) {
    if (isOfflineMode) {
        const saved = mockSavedOpps.get(phoneNumber);
        if (saved)
            saved.delete(slug);
        return;
    }
    try {
        const { error } = await supabase
            .from('user_saved_opportunities')
            .delete()
            .eq('phone_number', phoneNumber)
            .eq('opportunity_slug', slug);
        if (error)
            throw error;
    }
    catch (err) {
        console.error('Supabase unsaveOpportunity failed, falling back to mock:', err);
        const saved = mockSavedOpps.get(phoneNumber);
        if (saved)
            saved.delete(slug);
    }
}
// ==========================================
// 5. User Documents Checklist
// ==========================================
export async function getUserDocumentStatus(phoneNumber) {
    if (isOfflineMode) {
        const map = mockDocStatus.get(phoneNumber);
        if (!map)
            return [];
        return Array.from(map.entries()).map(([doc_type, avail]) => ({
            document_type: doc_type,
            is_available: avail
        }));
    }
    try {
        const { data, error } = await supabase
            .from('user_document_status')
            .select('document_type, is_available')
            .eq('phone_number', phoneNumber);
        if (error)
            throw error;
        return data || [];
    }
    catch (err) {
        console.error('Supabase getUserDocumentStatus failed, falling back to mock:', err);
        const map = mockDocStatus.get(phoneNumber);
        if (!map)
            return [];
        return Array.from(map.entries()).map(([doc_type, avail]) => ({
            document_type: doc_type,
            is_available: avail
        }));
    }
}
export async function updateUserDocumentStatus(phoneNumber, documentType, isAvailable) {
    if (isOfflineMode) {
        let map = mockDocStatus.get(phoneNumber);
        if (!map) {
            map = new Map();
            mockDocStatus.set(phoneNumber, map);
        }
        map.set(documentType, isAvailable);
        return;
    }
    try {
        const { error } = await supabase
            .from('user_document_status')
            .upsert({ phone_number: phoneNumber, document_type: documentType, is_available: isAvailable, updated_at: new Date().toISOString() }, { onConflict: 'phone_number,document_type' });
        if (error)
            throw error;
    }
    catch (err) {
        console.error('Supabase updateUserDocumentStatus failed, falling back to mock:', err);
        let map = mockDocStatus.get(phoneNumber);
        if (!map) {
            map = new Map();
            mockDocStatus.set(phoneNumber, map);
        }
        map.set(documentType, isAvailable);
    }
}
// ==========================================
// 6. User Activity Logs (Audit Trails)
// ==========================================
export async function logUserActivity(phoneNumber, activityType, metadata = {}) {
    const timestamp = new Date().toISOString();
    if (isOfflineMode) {
        mockActivityLogs.push({
            phone_number: phoneNumber,
            activity_type: activityType,
            metadata,
            created_at: timestamp
        });
        return;
    }
    try {
        const { error } = await supabase
            .from('user_activity_log')
            .insert({
            phone_number: phoneNumber,
            activity_type: activityType,
            metadata,
            created_at: timestamp
        });
        if (error) {
            console.warn('Logging user activity failed in DB:', error.message);
        }
    }
    catch (err) {
        // Fail silently to prevent user disruptions
        mockActivityLogs.push({ phone_number: phoneNumber, activity_type: activityType, metadata, created_at: timestamp });
    }
}
// ==========================================
// 7. Notification History & Deduplication
// ==========================================
export async function logNotification(phoneNumber, type, slug) {
    const timestamp = new Date().toISOString();
    if (isOfflineMode) {
        mockNotificationsLog.push({
            phone_number: phoneNumber,
            notification_type: type,
            opportunity_slug: slug,
            sent_at: timestamp
        });
        return;
    }
    try {
        const { error } = await supabase
            .from('user_notifications')
            .insert({
            phone_number: phoneNumber,
            notification_type: type,
            opportunity_slug: slug,
            sent_at: timestamp
        });
        if (error)
            throw error;
    }
    catch (err) {
        console.error('Supabase logNotification failed, applying locally:', err);
        mockNotificationsLog.push({ phone_number: phoneNumber, notification_type: type, opportunity_slug: slug, sent_at: timestamp });
    }
}
export async function hasNotificationBeenSent(phoneNumber, type, slug) {
    if (isOfflineMode) {
        return mockNotificationsLog.some(n => n.phone_number === phoneNumber &&
            n.notification_type === type &&
            n.opportunity_slug === slug);
    }
    try {
        let query = supabase
            .from('user_notifications')
            .select('id')
            .eq('phone_number', phoneNumber)
            .eq('notification_type', type);
        if (slug) {
            query = query.eq('opportunity_slug', slug);
        }
        else {
            query = query.is('opportunity_slug', null);
        }
        const { data, error } = await query;
        if (error)
            throw error;
        return (data && data.length > 0);
    }
    catch (err) {
        console.error('Supabase hasNotificationBeenSent failed, checking locally:', err);
        return mockNotificationsLog.some(n => n.phone_number === phoneNumber &&
            n.notification_type === type &&
            n.opportunity_slug === slug);
    }
}

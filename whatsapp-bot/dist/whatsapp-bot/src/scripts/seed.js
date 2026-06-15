import { supabase, isOfflineMode } from '../db';
import { mockOpportunities } from '../../../src/lib/mock-data';
import { mapOpportunityToDb } from '../mappers';
async function seed() {
    console.log('🌱 Seeding opportunities from mock-data.ts into Supabase...');
    if (isOfflineMode) {
        console.warn('⚠️ Seeding bypassed: Bot is running in offline/in-memory mode.');
        console.warn('💡 Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your .env file to enable cloud database seeding.');
        return;
    }
    // Map mockOpportunities to DB column names (snake_case)
    const dbOpps = mockOpportunities.map(mapOpportunityToDb);
    for (const opp of dbOpps) {
        const { error } = await supabase
            .from('opportunities')
            .upsert(opp, { onConflict: 'slug' });
        if (error) {
            console.error(`❌ Failed to seed opportunity "${opp.title}":`, error.message);
        }
        else {
            console.log(`✅ Seeded opportunity "${opp.title}"`);
        }
    }
    console.log('🏁 Seeding finished!');
}
seed().catch(err => {
    console.error('Fatal error during seed execution:', err);
    process.exit(1);
});

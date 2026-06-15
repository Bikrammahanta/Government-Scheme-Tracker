import express from 'express';
import dotenv from 'dotenv';
import { handleWhatsAppMessage } from './bot';
import { initRemindersCron } from './reminders';
import adminRouter from './admin';
import { verifyWebhookSignature, rateLimiterByPhone } from './security';
dotenv.config();
const app = express();
// Parse JSON and store raw body buffer for signature validation
app.use(express.json({
    verify: (req, res, buf) => {
        req.rawBody = buf;
    }
}));
const PORT = process.env.PORT || 4000;
/**
 * Webhook Verification (GET /webhook)
 * Used by Meta to verify webhook validity upon setup.
 */
app.get('/webhook', (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    if (mode && token) {
        if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
            console.log('✅ Webhook successfully verified by Meta.');
            res.status(200).send(challenge);
        }
        else {
            console.warn('❌ Webhook verification failed: verify_token mismatch.');
            res.sendStatus(403);
        }
    }
    else {
        res.sendStatus(400);
    }
});
/**
 * Webhook Events Receiver (POST /webhook)
 * Triggered by Meta when a user sends a message.
 * Secured via HMAC-SHA256 signature verification and token-bucket rate limiting.
 */
app.post('/webhook', verifyWebhookSignature, rateLimiterByPhone, async (req, res) => {
    try {
        const body = req.body;
        if (body.object === 'whatsapp_business_account') {
            const entry = body.entry?.[0];
            const changes = entry?.changes?.[0];
            const val = changes?.value;
            const messages = val?.messages;
            const contacts = val?.contacts;
            if (messages && messages[0]) {
                const message = messages[0];
                const senderPhone = message.from;
                // Retrieve profile name from WhatsApp contact metadata
                const metaUserName = contacts?.[0]?.profile?.name || 'Citizen';
                if (message.type === 'text') {
                    const text = message.text.body;
                    console.log(`Incoming message from ${senderPhone} (${metaUserName}): "${text}"`);
                    // Delegate message to bot router state machine, passing metadata profile name
                    const reply = await handleWhatsAppMessage(senderPhone, text, metaUserName);
                    // Send response back
                    await sendWhatsAppMessage(senderPhone, reply);
                }
                else {
                    // Send warning for non-text messages
                    await sendWhatsAppMessage(senderPhone, "Currently, I can only understand text messages. Please type text or use selection numbers.");
                }
            }
            res.sendStatus(200);
        }
        else {
            res.sendStatus(404);
        }
    }
    catch (err) {
        console.error('Error handling webhook payload:', err);
        res.sendStatus(500);
    }
});
/**
 * Helper to send a text message using Meta WhatsApp Cloud API.
 */
export async function sendWhatsAppMessage(to, text) {
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    if (!phoneId || !token) {
        console.log(`[DRY-RUN SEND to ${to}]:\n${text}\n--------------------`);
        return;
    }
    const url = `https://graph.facebook.com/v18.0/${phoneId}/messages`;
    const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: to,
        type: 'text',
        text: { body: text }
    };
    try {
        const res = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        });
        if (!res.ok) {
            const errorBody = await res.json();
            console.error(`Meta Graph API error response:`, JSON.stringify(errorBody));
        }
    }
    catch (err) {
        console.error('Failed to dispatch message to Meta Graph API:', err);
    }
}
// Mount the Web Admin Dashboard Router
app.use(adminRouter);
app.listen(PORT, () => {
    console.log(`🚀 WhatsApp Bot Server is running on port ${PORT}`);
    console.log(`🔗 Admin Dashboard UI is available at http://localhost:${PORT}/admin`);
    console.log(`🔗 Configure your Meta Webhook to point to http://localhost:${PORT}/webhook`);
    // Start automated cron reminders for onboarding prompts and deadlines
    initRemindersCron();
});

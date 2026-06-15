import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

// Custom request interface to support rawBody
export interface SecureRequest extends Request {
  rawBody?: Buffer;
}

/**
 * Webhook HMAC-SHA256 signature verification middleware.
 * Verifies that the payload was sent by Meta using the configured APP_SECRET.
 */
export function verifyWebhookSignature(req: SecureRequest, res: Response, next: NextFunction) {
  const signatureHeader = req.headers['x-hub-signature-256'] as string;
  const appSecret = process.env.APP_SECRET;

  // In local test environments without APP_SECRET, bypass verification
  if (!appSecret) {
    if (process.env.NODE_ENV === 'production') {
      console.error('❌ CRITICAL SECURITY ALERT: APP_SECRET is missing in production environment!');
      return res.status(500).send('Secure configuration missing.');
    }
    console.warn('⚠️ Webhook Signature Verification Bypassed: APP_SECRET not set in environment.');
    return next();
  }

  if (!signatureHeader) {
    console.warn('⚠️ Webhook Signature Verification Failed: Missing x-hub-signature-256 header.');
    return res.status(401).send('Missing signature header.');
  }

  const parts = signatureHeader.split('=');
  if (parts.length !== 2 || parts[0] !== 'sha256') {
    console.warn('⚠️ Webhook Signature Verification Failed: Invalid signature format.');
    return res.status(400).send('Invalid signature format.');
  }

  const signature = parts[1];
  const rawBody = req.rawBody;

  if (!rawBody) {
    console.warn('⚠️ Webhook Signature Verification Failed: Raw body is empty.');
    return res.status(400).send('Raw body is required for verification.');
  }

  // Compute HMAC
  const hmac = crypto.createHmac('sha256', appSecret);
  hmac.update(rawBody);
  const expectedSignature = hmac.digest('hex');

  // Time-constant comparison to prevent timing attacks
  try {
    const isVerified = crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    );

    if (isVerified) {
      return next();
    }
  } catch (err) {
    // Catch length mismatches
  }

  console.warn('❌ Webhook Signature Verification Failed: HMAC signature mismatch.');
  return res.status(401).send('Signature mismatch.');
}

// Simple in-memory token bucket rate limiter
interface RateLimitBucket {
  tokens: number;
  lastRefill: number;
}

const rateLimitStore = new Map<string, RateLimitBucket>();

// Limit: 60 requests per minute
const LIMIT_WINDOW_MS = 60 * 1000;
const MAX_TOKENS = 60;
const REFILL_RATE = MAX_TOKENS / LIMIT_WINDOW_MS; // tokens per ms

/**
 * Helper to check and decrement tokens for a key (IP or phone number).
 */
export function isRateLimited(key: string): boolean {
  const now = Date.now();
  let bucket = rateLimitStore.get(key);

  if (!bucket) {
    bucket = { tokens: MAX_TOKENS, lastRefill: now };
    rateLimitStore.set(key, bucket);
  } else {
    // Refill tokens based on time elapsed
    const elapsed = now - bucket.lastRefill;
    const refilledTokens = elapsed * REFILL_RATE;
    bucket.tokens = Math.min(MAX_TOKENS, bucket.tokens + refilledTokens);
    bucket.lastRefill = now;
  }

  if (bucket.tokens >= 1) {
    bucket.tokens -= 1;
    return false; // Not limited
  }

  return true; // Limited
}

/**
 * Express middleware to rate limit by IP address (useful for Admin Dashboard APIs).
 */
export function rateLimiterByIp(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown-ip';
  if (isRateLimited(`ip:${ip}`)) {
    console.warn(`Rate limit exceeded for IP: ${ip}`);
    return res.status(429).send('Too many requests. Please try again later.');
  }
  next();
}

/**
 * Express middleware to rate limit by phone number for the WhatsApp webhook.
 */
export function rateLimiterByPhone(req: Request, res: Response, next: NextFunction) {
  try {
    const body = req.body;
    if (body.object === 'whatsapp_business_account') {
      const entry = body.entry?.[0];
      const changes = entry?.changes?.[0];
      const val = changes?.value;
      const messages = val?.messages;

      if (messages && messages[0]) {
        const phone = messages[0].from;
        if (phone && isRateLimited(`phone:${phone}`)) {
          console.warn(`Rate limit exceeded for WhatsApp sender: ${phone}`);
          // We respond with 200 OK so Meta doesn't retry sending, but we drop the event.
          return res.status(200).send('Rate limited.');
        }
      }
    }
  } catch (err) {
    console.error('Error running rate limiter:', err);
  }
  next();
}

/**
 * Sanitizes a phone number to only contain numeric characters.
 */
export function sanitizePhoneNumber(phone: string): string {
  return phone.replace(/[^0-9]/g, '');
}

/**
 * Validates that a string is a clean phone number.
 */
export function isValidPhoneNumber(phone: string): boolean {
  const clean = sanitizePhoneNumber(phone);
  // Indian phone numbers on WhatsApp usually have 11-13 digits (e.g. country code 91 + 10 digit number)
  return clean.length >= 10 && clean.length <= 15;
}

/**
 * Sanitizes numeric user input (e.g. age, income).
 */
export function sanitizeNumberInput(input: string): number {
  const clean = input.replace(/[^0-9]/g, '');
  return parseInt(clean, 10);
}

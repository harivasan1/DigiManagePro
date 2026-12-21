import crypto from 'crypto';
import type { IncomingMessage, ServerResponse } from 'http';
import { z } from 'zod';

const MAX_BODY_BYTES = 16 * 1024;
const CONTACT_WINDOW_MS = 10 * 60 * 1000;
const CONTACT_MAX_PER_WINDOW = 5;
const DEFAULT_CONTACT_EMAIL = 'kharivasan@gmail.com';
const contactRateBuckets = new Map<string, number[]>();

const ContactRequestSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  company: z.string().trim().max(120).optional().default(''),
  message: z.string().trim().min(10).max(2000),
  website: z.string().max(200).optional().default(''),
});

type VercelRequest = IncomingMessage & {
  body?: unknown;
};

type VercelResponse = ServerResponse & {
  status?: (code: number) => VercelResponse;
  json?: (payload: unknown) => void;
};

function sendJson(res: VercelResponse, statusCode: number, payload: unknown, extraHeaders?: Record<string, string>) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      res.setHeader(k, v);
    }
  }
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const statusRes = res.status(statusCode);
    if (typeof statusRes.json === 'function') {
      statusRes.json(payload);
      return;
    }
  }
  res.statusCode = statusCode;
  res.end(JSON.stringify(payload));
}

function getClientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return String(forwarded[0]).trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  if (contactRateBuckets.size > 1000) {
    for (const [key, timestamps] of contactRateBuckets.entries()) {
      const fresh = timestamps.filter((t) => now - t < CONTACT_WINDOW_MS);
      if (fresh.length === 0) contactRateBuckets.delete(key);
      else contactRateBuckets.set(key, fresh);
    }
  }
  const existing = (contactRateBuckets.get(ip) ?? []).filter((t) => now - t < CONTACT_WINDOW_MS);
  if (existing.length >= CONTACT_MAX_PER_WINDOW) return false;
  existing.push(now);
  contactRateBuckets.set(ip, existing);
  return true;
}

async function readJsonBody(req: VercelRequest): Promise<{ ok: true; data: unknown } | { ok: false; status: number; error: string }> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
        return { ok: false, status: 413, error: 'Message payload is too large.' };
      }
      try {
        return { ok: true, data: JSON.parse(req.body) };
      } catch {
        return { ok: false, status: 400, error: 'Invalid JSON request body.' };
      }
    }
    return { ok: true, data: req.body };
  }

  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > MAX_BODY_BYTES) {
      return { ok: false, status: 413, error: 'Message payload is too large.' };
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return { ok: true, data: {} };
  try {
    return { ok: true, data: JSON.parse(raw) };
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON request body.' };
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed.' }, { Allow: 'POST' });
    return;
  }

  try {
    const clientIp = getClientIp(req);
    if (!checkRateLimit(clientIp)) {
      sendJson(res, 429, {
        error: 'Too many inquiries submitted recently. Please wait a few minutes and try again.',
      });
      return;
    }

    const bodyResult = await readJsonBody(req);
    if (!bodyResult.ok) {
      sendJson(res, bodyResult.status, { error: bodyResult.error });
      return;
    }

    const parsed = ContactRequestSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      sendJson(res, 400, {
        error: 'Please check your name, email address, and message (at least 10 characters).',
      });
      return;
    }

    const { name, email, company, message, website } = parsed.data;
    const referenceId = `DMP-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const receivedAt = new Date().toISOString();

    // Silent honeypot filter — bots receive a benign 200 without forwarding.
    if (website.trim().length > 0) {
      sendJson(res, 200, { ok: true, referenceId, emailDelivered: false, receivedAt });
      return;
    }

    let emailDelivered = false;
    const resendKey = process.env.RESEND_API_KEY?.trim();
    const toEmail = process.env.CONTACT_TO_EMAIL?.trim() || DEFAULT_CONTACT_EMAIL;
    const fromEmail = process.env.CONTACT_FROM_EMAIL?.trim() || 'onboarding@resend.dev';

    if (resendKey && toEmail) {
      try {
        const textLines = [
          `New DigiManagePro Contact Inquiry (${referenceId})`,
          `Name: ${name}`,
          `Email: ${email}`,
          ...(company ? [`Company: ${company}`] : []),
          `Received: ${receivedAt}`,
          '',
          'Message:',
          message,
        ];
        const safeSubjectName = name.replace(/[\r\n]+/g, ' ').trim();
        const resp = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [toEmail],
            reply_to: email,
            subject: `[DigiManagePro] Inquiry ${referenceId} from ${safeSubjectName}`,
            text: textLines.join('\n'),
          }),
        });
        emailDelivered = resp.ok;
      } catch (mailErr) {
        console.error('Contact email forwarding failed:', mailErr);
      }
    }

    sendJson(res, 200, { ok: true, referenceId, emailDelivered, receivedAt });
  } catch (err) {
    console.error('Contact serverless API error:', err);
    sendJson(res, 500, { error: 'Unable to submit your message right now. Please email us directly.' });
  }
}

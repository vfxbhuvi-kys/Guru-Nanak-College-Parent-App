/** Web Push: which devices asked for notifications, and what to send them. */
import { sendNotification } from 'web-push';
import { check } from './check.js';
import type { Db } from './db.js';

export interface Device {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface Push {
  publicKey: string;
  /** Rejects with a `statusCode` when the push service refuses. */
  send(device: Device, payload: string): Promise<void>;
}

export interface Note {
  title: string;
  body: string;
  /** The screen a tap opens. */
  open: 'att' | 'feedback';
  /** A later note with the same tag replaces the earlier one. */
  tag: string;
}

type Lang = 'en' | 'ta';

export function webPushFromEnv(): Push | undefined {
  const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey } = process.env;
  if (!publicKey || !privateKey) return undefined;
  const vapidDetails = { subject: 'https://guru-nanak-college-parent-app.vercel.app', publicKey, privateKey };
  return {
    publicKey,
    send: async (device, payload) => {
      await sendNotification(
        { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } },
        payload,
        { vapidDetails, TTL: 86_400, urgency: 'high', timeout: 5000 }
      );
    },
  };
}

/** The server posts to this address, so only the browsers' own push services are allowed. */
const PUSH_HOSTS = /^(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com|[a-z0-9.-]*push\.apple\.com)$/;

function parseEndpoint(value: unknown): string {
  check(typeof value === 'string' && value.length <= 1000, 'bad_subscription');
  let url: URL | undefined;
  try {
    url = new URL(value);
  } catch {
    // Reported below.
  }
  check(url && url.protocol === 'https:' && !url.port && PUSH_HOSTS.test(url.hostname), 'bad_subscription');
  return value;
}

const isKey = (value: unknown, min: number, max: number) =>
  typeof value === 'string' && value.length >= min && value.length <= max && /^[A-Za-z0-9_-]+=*$/.test(value);

export async function pushSubscribe(db: Db, body: any, tokenHash: string) {
  const endpoint = parseEndpoint(body?.endpoint);
  const p256dh = body?.keys?.p256dh;
  const auth = body?.keys?.auth;
  check(isKey(p256dh, 80, 100) && isKey(auth, 16, 32), 'bad_subscription');
  // A phone handed to someone else moves to their sign-in.
  await db.query(
    `INSERT INTO push_subscriptions (endpoint, token_hash, p256dh, auth, lang) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (endpoint) DO UPDATE
     SET token_hash = excluded.token_hash, p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang`,
    [endpoint, tokenHash, p256dh, auth, body?.lang === 'ta' ? 'ta' : 'en']
  );
  return { ok: true };
}

export async function pushUnsubscribe(db: Db, body: any, userId: number) {
  await db.query(
    `DELETE FROM push_subscriptions p USING sessions s
     WHERE p.token_hash = s.token_hash AND s.user_id = $2 AND p.endpoint = $1`,
    [String(body?.endpoint ?? ''), userId]
  );
  return { ok: true };
}

/**
 * Sends to every signed-in device of these users. It never throws: what was saved
 * stays saved whether or not a notification gets through.
 */
export async function notify(
  db: Db,
  push: Push | undefined,
  userIds: number[],
  note: (lang: Lang, userId: number) => Note,
  now: Date
): Promise<void> {
  if (!push || userIds.length === 0) return;
  try {
    const devices = (
      await db.query(
        `SELECT p.endpoint, p.p256dh, p.auth, p.lang, s.user_id FROM push_subscriptions p
         JOIN sessions s ON s.token_hash = p.token_hash
         WHERE s.user_id = ANY($1) AND s.expires_at > $2`,
        [userIds, now]
      )
    ).rows;
    await Promise.all(
      devices.map(async (d) => {
        try {
          await push.send(d, JSON.stringify(note(d.lang, d.user_id)));
        } catch (error: any) {
          // 404 and 410: the browser has dropped this subscription for good.
          if (error?.statusCode === 404 || error?.statusCode === 410) {
            await db.query('DELETE FROM push_subscriptions WHERE endpoint = $1', [d.endpoint]);
          } else {
            console.error('Push failed', error?.statusCode ?? error?.message);
          }
        }
      })
    );
  } catch (error) {
    console.error('Push failed', error);
  }
}

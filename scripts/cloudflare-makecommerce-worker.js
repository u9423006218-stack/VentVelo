/**
 * VentVelo MakeCommerce (Maksekeskus) Serverless Payment Gateway — Cloudflare Worker
 *
 * Keeps your MakeCommerce Secret Key strictly server-side (never exposed in GitHub Pages JS).
 *
 * Setup (2 minutes in Cloudflare Dashboard -> Workers & Pages -> Create Worker):
 * 1. Paste this entire file into your Cloudflare Worker and deploy.
 * 2. In Worker Settings -> Variables & Secrets, add:
 *    - MAKECOMMERCE_SHOP_ID      (Secret/Text: your MakeCommerce Veikala ID)
 *    - MAKECOMMERCE_SECRET_KEY   (Secret: REGENERATE a fresh Slepenā atslēga if previously shared!)
 *    - MAKECOMMERCE_ENV          (Text: "live" or "test", defaults to "live")
 *    - STORE_ORIGIN              (Text: "https://www.ventvelo.lv")
 * 3. Copy the Worker URL (e.g. https://ventvelo-pay.yourname.workers.dev) into:
 *    - GitHub Repo Settings -> Secrets and variables -> Actions -> Variables:
 *      VITE_MAKECOMMERCE_API_URL    = https://ventvelo-pay.yourname.workers.dev
 *      VITE_MAKECOMMERCE_PUBLIC_KEY = <your Publiskā atslēga>
 *      VITE_MAKECOMMERCE_ENV        = live
 * 4. In MakeCommerce Portal (merchant.maksekeskus.ee/api.html):
 *    - Atgriešanas URL:    POST -> https://ventvelo-pay.yourname.workers.dev/return
 *    - Pārtraukšanas URL:  POST -> https://ventvelo-pay.yourname.workers.dev/cancel
 *    - Paziņojumu URL:     POST -> https://ventvelo-pay.yourname.workers.dev/notification
 */

const ALLOWED_ORIGINS = new Set([
  'https://www.ventvelo.lv',
  'http://www.ventvelo.lv',
  'https://ventvelo.lv',
  'http://ventvelo.lv',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

function getCorsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const storeOrigin = (env.STORE_ORIGIN || 'https://www.ventvelo.lv').replace(/\/$/, '');
  const isAllowed =
    ALLOWED_ORIGINS.has(origin) ||
    origin === storeOrigin ||
    origin.endsWith('.run.app') ||
    origin.endsWith('.github.io');

  return {
    'Access-Control-Allow-Origin': isAllowed ? origin : storeOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  };
}

function getApiBase(env) {
  return String(env.MAKECOMMERCE_ENV || 'live').toLowerCase() === 'test'
    ? 'https://api-test.maksekeskus.ee/v1'
    : 'https://api.maksekeskus.ee/v1';
}

function getBasicAuth(env) {
  const raw = `${env.MAKECOMMERCE_SHOP_ID}:${env.MAKECOMMERCE_SECRET_KEY}`;
  return `Basic ${btoa(raw)}`;
}

async function computeMaksekeskusMac(jsonString, secretKey) {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${jsonString}${secretKey}`);
  const digest = await crypto.subtle.digest('SHA-512', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

async function verifyMaksekeskusMac(jsonString, receivedMac, secretKey) {
  if (!jsonString || !receivedMac || !secretKey) return false;
  const expected = await computeMaksekeskusMac(jsonString, secretKey);
  return expected === String(receivedMac).trim().toUpperCase();
}

async function readCallbackParams(request) {
  const url = new URL(request.url);
  if (request.method === 'POST') {
    const ct = request.headers.get('Content-Type') || '';
    if (ct.includes('application/x-www-form-urlencoded') || ct.includes('multipart/form-data')) {
      const form = await request.formData();
      return {
        json: String(form.get('json') || ''),
        mac: String(form.get('mac') || ''),
      };
    }
    try {
      const body = await request.json();
      return {
        json: typeof body.json === 'string' ? body.json : JSON.stringify(body.json || body),
        mac: String(body.mac || ''),
      };
    } catch {
      return { json: '', mac: '' };
    }
  }
  return {
    json: url.searchParams.get('json') || '',
    mac: url.searchParams.get('mac') || '',
  };
}

export default {
  async fetch(request, env) {
    const cors = getCorsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    if (!env.MAKECOMMERCE_SHOP_ID || !env.MAKECOMMERCE_SECRET_KEY) {
      return new Response(
        JSON.stringify({ error: 'MakeCommerce Worker credentials not configured.' }),
        { status: 500, headers: { ...cors, 'Content-Type': 'application/json' } }
      );
    }

    const url = new URL(request.url);
    const workerOrigin = url.origin;
    const storeOrigin = (env.STORE_ORIGIN || 'https://www.ventvelo.lv').replace(/\/$/, '');
    const apiBase = getApiBase(env);
    const authHeader = getBasicAuth(env);

    // 1. Create MakeCommerce Transaction
    if (request.method === 'POST' && url.pathname === '/transactions') {
      try {
        const body = await request.json();
        const amountNumber = Number(body.amount);
        if (!Number.isFinite(amountNumber) || amountNumber <= 0) {
          return new Response(JSON.stringify({ error: 'Invalid transaction amount.' }), {
            status: 400,
            headers: { ...cors, 'Content-Type': 'application/json' },
          });
        }

        const amountFormatted = amountNumber.toFixed(2);
        const currency = String(body.currency || 'EUR').toUpperCase();
        const reference = String(body.reference || `VV-${Date.now()}`).slice(0, 20);
        const customerIp =
          request.headers.get('CF-Connecting-IP') ||
          request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
          '127.0.0.1';

        const payload = {
          transaction: {
            amount: amountFormatted,
            currency,
            reference,
            merchant_data: String(body.merchantData || reference).slice(0, 255),
            transaction_url: {
              return_url: {
                url: `${workerOrigin}/return?ref=${encodeURIComponent(reference)}`,
                method: 'POST',
              },
              cancel_url: {
                url: `${workerOrigin}/cancel?ref=${encodeURIComponent(reference)}`,
                method: 'POST',
              },
              notification_url: {
                url: `${workerOrigin}/notification`,
                method: 'POST',
              },
            },
          },
          customer: {
            ip: customerIp,
            country: String(body.country || 'LV').toUpperCase().slice(0, 2),
            locale: String(body.locale || 'lv').toLowerCase().slice(0, 2),
            email: body.email ? String(body.email).trim() : undefined,
          },
        };

        const mcRes = await fetch(`${apiBase}/transactions`, {
          method: 'POST',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
        });

        const mcData = await mcRes.json();
        if (!mcRes.ok) {
          return new Response(JSON.stringify({ error: mcData?.message || 'MakeCommerce API error', details: mcData }), {
            status: mcRes.status,
            headers: { ...cors, 'Content-Type': 'application/json' },
          });
        }

        return new Response(
          JSON.stringify({
            id: mcData.id,
            reference: mcData.reference || reference,
            status: mcData.status,
            amount: mcData.amount,
            currency: mcData.currency,
            paymentMethods: mcData.payment_methods || null,
          }),
          { status: 200, headers: { ...cors, 'Content-Type': 'application/json' } }
        );
      } catch (err) {
        return new Response(JSON.stringify({ error: err?.message || 'Failed to create transaction' }), {
          status: 500,
          headers: { ...cors, 'Content-Type': 'application/json' },
        });
      }
    }

    // 2. Complete One-Time Card Payment with checkout.min.js token
    const payMatch = url.pathname.match(/^\/transactions\/([^/]+)\/pay$/);
    if (request.method === 'POST' && payMatch) {
      try {
        const txId = decodeURIComponent(payMatch[1]);
        const body = await request.json();
        if (!body.token) {
          return new Response(JSON.stringify({ error: 'Missing payment token.' }), {
            status: 400,
            headers: { ...cors, 'Content-Type': 'application/json' },
          });
        }

        const payPayload = {
          token: body.token,
          amount: body.amount ? Number(body.amount).toFixed(2) : undefined,
          currency: body.currency ? String(body.currency).toUpperCase() : undefined,
        };

        const mcRes = await fetch(`${apiBase}/transactions/${encodeURIComponent(txId)}/payments`, {
          method: 'POST',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payPayload),
        });

        const mcData = await mcRes.json();
        if (!mcRes.ok) {
          return new Response(JSON.stringify({ error: mcData?.message || 'Card payment failed', details: mcData }), {
            status: mcRes.status,
            headers: { ...cors, 'Content-Type': 'application/json' },
          });
        }

        return new Response(
          JSON.stringify({
            id: mcData.transaction?.id || txId,
            status: mcData.transaction?.status || mcData.status || 'COMPLETED',
            paymentId: mcData.id,
          }),
          { status: 200, headers: { ...cors, 'Content-Type': 'application/json' } }
        );
      } catch (err) {
        return new Response(JSON.stringify({ error: err?.message || 'Failed to finalize card payment' }), {
          status: 500,
          headers: { ...cors, 'Content-Type': 'application/json' },
        });
      }
    }

    // 3. Return URL handler (BankLink or Card 3DS redirect back to www.ventvelo.lv)
    if (url.pathname === '/return') {
      const { json, mac } = await readCallbackParams(request);
      const ref = url.searchParams.get('ref') || '';
      let parsed = {};
      let verified = false;

      if (json && mac) {
        verified = await verifyMaksekeskusMac(json, mac, env.MAKECOMMERCE_SECRET_KEY);
        try {
          parsed = JSON.parse(json);
        } catch {
          parsed = {};
        }
      }

      const txStatus = String(parsed.status || '').toUpperCase();
      const txId = String(parsed.transaction || parsed.id || '');
      const orderRef = String(parsed.reference || parsed.merchant_data || ref || '');

      const outcome =
        verified && txStatus === 'COMPLETED'
          ? 'completed'
          : txStatus === 'CANCELLED'
            ? 'cancelled'
            : verified
              ? 'pending'
              : 'failed';

      const target = `${storeOrigin}/?mc_status=${encodeURIComponent(outcome)}&mc_ref=${encodeURIComponent(
        orderRef
      )}&mc_tx=${encodeURIComponent(txId)}`;

      return Response.redirect(target, 303);
    }

    // 4. Cancel URL handler
    if (url.pathname === '/cancel') {
      const ref = url.searchParams.get('ref') || '';
      const target = `${storeOrigin}/?mc_status=cancelled&mc_ref=${encodeURIComponent(ref)}`;
      return Response.redirect(target, 303);
    }

    // 5. Server-to-Server Notification Webhook (MAC verified)
    if (request.method === 'POST' && url.pathname === '/notification') {
      const { json, mac } = await readCallbackParams(request);
      const verified = await verifyMaksekeskusMac(json, mac, env.MAKECOMMERCE_SECRET_KEY);
      if (!verified) {
        return new Response('Invalid MAC signature', { status: 400 });
      }
      return new Response('OK', { status: 200 });
    }

    return new Response(JSON.stringify({ ok: true, service: 'ventvelo-makecommerce-gateway' }), {
      status: 200,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  },
};

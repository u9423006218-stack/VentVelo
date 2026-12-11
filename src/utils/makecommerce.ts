import { OrderRecord } from '../types';
import { InvoiceDispatchPayload } from './invoiceEmail';

export interface MakeCommerceBankMethod {
  name: string;
  country?: string;
  url: string;
  logo_url?: string;
  channel?: string;
}

export interface MakeCommerceTransactionResponse {
  id: string;
  reference: string;
  status: string;
  amount: string;
  currency: string;
  paymentMethods?: {
    banklinks?: MakeCommerceBankMethod[];
    cards?: { name: string; url?: string }[];
    other?: { name: string; url?: string }[];
  } | null;
}

export interface PendingMakeCommerceOrder {
  order: OrderRecord;
  invoicePayload: InvoiceDispatchPayload;
  clearCartOnSuccess: boolean;
  transactionId?: string;
}

const PENDING_MC_ORDER_KEY = 'ventvelo_pending_mc_order_v1';

export function getMakeCommerceConfig() {
  const apiUrl = (import.meta.env.VITE_MAKECOMMERCE_API_URL || '').trim().replace(/\/$/, '');
  const publicKey = (import.meta.env.VITE_MAKECOMMERCE_PUBLIC_KEY || '').trim();
  const envMode = (import.meta.env.VITE_MAKECOMMERCE_ENV || 'live').trim().toLowerCase() === 'test' ? 'test' : 'live';

  return {
    apiUrl,
    publicKey,
    envMode,
    checkoutScriptUrl:
      envMode === 'test'
        ? 'https://static.cc-test.maksekeskus.ee/checkout/dist/checkout.min.js'
        : 'https://static.cc.maksekeskus.ee/checkout/dist/checkout.min.js',
  };
}

export function isMakeCommerceConfigured(): boolean {
  const { apiUrl, publicKey } = getMakeCommerceConfig();
  return Boolean(apiUrl && publicKey);
}

export function findBanklinkUrl(
  paymentMethods: MakeCommerceTransactionResponse['paymentMethods'],
  bankId: 'swedbank' | 'seb' | 'citadele' | 'luminor'
): string | null {
  const links = paymentMethods?.banklinks || [];
  const lvFirst = links.filter((b) => (b.country || 'lv').toLowerCase() === 'lv');
  const pool = lvFirst.length > 0 ? lvFirst : links;
  const match = pool.find((b) => String(b.name || '').toLowerCase().includes(bankId));
  return match?.url || null;
}

export async function createMakeCommerceTransaction(params: {
  amountEur: number;
  currency?: string;
  reference: string;
  email: string;
  merchantData?: string;
}): Promise<MakeCommerceTransactionResponse> {
  const { apiUrl } = getMakeCommerceConfig();
  if (!apiUrl) {
    throw new Error('MakeCommerce API URL nav konfigurēts.');
  }

  const res = await fetch(`${apiUrl}/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount: params.amountEur,
      currency: params.currency || 'EUR',
      reference: params.reference,
      email: params.email,
      country: 'LV',
      locale: 'lv',
      merchantData: params.merchantData || params.reference,
    }),
  });

  const data = await res.json();
  if (!res.ok || !data?.id) {
    throw new Error(data?.error || 'Neizdevās izveidot MakeCommerce maksājuma transakciju.');
  }
  return data as MakeCommerceTransactionResponse;
}

export async function completeMakeCommerceCardPayment(params: {
  transactionId: string;
  token: string;
  amountEur: number;
  currency?: string;
}): Promise<{ id: string; status: string }> {
  const { apiUrl } = getMakeCommerceConfig();
  const res = await fetch(`${apiUrl}/transactions/${encodeURIComponent(params.transactionId)}/pay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: params.token,
      amount: params.amountEur,
      currency: params.currency || 'EUR',
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Neizdevās apstiprināt kartes maksājumu.');
  }
  return data;
}

interface MaksekeskusGlobal {
  Checkout?: new (options: {
    key: string;
    transaction: string;
    amount?: string;
    currency?: string;
    email?: string;
    locale?: string;
    completed?: (res: { token?: string; id?: string; status?: string }) => void;
    cancelled?: () => void;
  }) => { open: () => void };
}

function getMaksekeskusGlobal(): MaksekeskusGlobal | undefined {
  return (window as unknown as { Maksekeskus?: MaksekeskusGlobal }).Maksekeskus;
}

export async function loadMakeCommerceCheckoutScript(): Promise<MaksekeskusGlobal> {
  const existing = getMaksekeskusGlobal();
  if (existing?.Checkout) return existing;

  const { checkoutScriptUrl } = getMakeCommerceConfig();

  await new Promise<void>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${checkoutScriptUrl}"]`
    );
    if (existingScript) {
      if (getMaksekeskusGlobal()?.Checkout) {
        resolve();
        return;
      }
      existingScript.addEventListener('load', () => resolve(), { once: true });
      existingScript.addEventListener('error', () => reject(new Error('Neizdevās ielādēt MakeCommerce Checkout skriptu.')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = checkoutScriptUrl;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(
        new Error(
          'Neizdevās ielādēt MakeCommerce kartes maksājumu logu (pārbaudiet HTTPS domēna apstiprinājumu).'
        )
      );
    document.head.appendChild(script);
  });

  const loaded = getMaksekeskusGlobal();
  if (!loaded?.Checkout) {
    throw new Error('MakeCommerce Checkout bibliotēka nav pieejama šajā domēnā.');
  }
  return loaded;
}

export async function openMakeCommerceCardCheckout(params: {
  transactionId: string;
  amountEur: number;
  currency?: string;
  email: string;
}): Promise<{ token: string; transactionId: string }> {
  const { publicKey } = getMakeCommerceConfig();
  const mc = await loadMakeCommerceCheckoutScript();

  return new Promise((resolve, reject) => {
    if (!mc.Checkout) {
      reject(new Error('MakeCommerce Checkout nav gatavs.'));
      return;
    }
    const checkout = new mc.Checkout({
      key: publicKey,
      transaction: params.transactionId,
      amount: params.amountEur.toFixed(2),
      currency: params.currency || 'EUR',
      email: params.email,
      locale: 'lv',
      completed: (data) => {
        if (data?.token) {
          resolve({ token: data.token, transactionId: data.id || params.transactionId });
        } else {
          reject(new Error('MakeCommerce neatgrieza maksājuma žetonu.'));
        }
      },
      cancelled: () => {
        reject(new Error('Kartes maksājums tika atcelts.'));
      },
    });
    checkout.open();
  });
}

export function savePendingMakeCommerceOrder(pending: PendingMakeCommerceOrder): void {
  try {
    localStorage.setItem(PENDING_MC_ORDER_KEY, JSON.stringify(pending));
  } catch {
    // ignore storage quota failures
  }
}

export function consumePendingMakeCommerceOrder(): PendingMakeCommerceOrder | null {
  try {
    const raw = localStorage.getItem(PENDING_MC_ORDER_KEY);
    if (!raw) return null;
    localStorage.removeItem(PENDING_MC_ORDER_KEY);
    return JSON.parse(raw) as PendingMakeCommerceOrder;
  } catch {
    return null;
  }
}

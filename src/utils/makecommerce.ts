import { OrderRecord } from '../types';
import { InvoiceDispatchPayload } from './invoiceEmail';

export interface MakeCommerceBankMethod {
  name: string;
  country?: string;
  url: string;
  logo_url?: string;
  channel?: string;
  display_name?: string;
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
const MC_COMPLETED_CB = '__ventveloMcCompleted';
const MC_CANCELLED_CB = '__ventveloMcCancelled';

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
  bankId: 'swedbank' | 'seb' | 'citadele' | 'luminor' | 'revolut' | 'other'
): string | null {
  if (bankId === 'other') {
    const redirect = paymentMethods?.other?.find((o) => o.name === 'redirect' && o.url);
    return redirect?.url || null;
  }

  const links = paymentMethods?.banklinks || [];
  const lvFirst = links.filter((b) => (b.country || 'lv').toLowerCase() === 'lv');
  const pool = lvFirst.length > 0 ? lvFirst : links;
  const aliases = bankId === 'luminor' ? ['luminor', 'dnb', 'nordea'] : [bankId];

  const match = pool.find((b) => {
    const label = `${b.name || ''} ${b.channel || ''} ${b.display_name || ''}`.toLowerCase();
    return aliases.some((a) => label.includes(a));
  });
  return match?.url || null;
}

export function hasMakeCommerceCardsEnabled(
  paymentMethods: MakeCommerceTransactionResponse['paymentMethods']
): boolean {
  return Boolean(paymentMethods?.cards && paymentMethods.cards.length > 0);
}

export function findMakeCommerceCardFallbackUrl(
  paymentMethods: MakeCommerceTransactionResponse['paymentMethods']
): string | null {
  const cardRedirect = paymentMethods?.cards?.find((c) => Boolean(c.url))?.url;
  if (cardRedirect) return cardRedirect;
  return paymentMethods?.other?.find((o) => o.name === 'redirect' && o.url)?.url || null;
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
      returnOrigin: window.location.origin,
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
  token?: string;
  amountEur: number;
  currency?: string;
}): Promise<{ id: string; status: string }> {
  const { apiUrl } = getMakeCommerceConfig();
  const res = await fetch(`${apiUrl}/transactions/${encodeURIComponent(params.transactionId)}/pay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: params.token || '',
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

interface MaksekeskusCheckoutInstance {
  initialize?: (opts: Record<string, unknown> | null) => unknown;
  open?: (opts?: Record<string, unknown>) => void;
  showModal?: () => void;
  messageListener?: (enable: boolean) => void;
}

interface MaksekeskusGlobal {
  Checkout?: MaksekeskusCheckoutInstance;
}

function getMaksekeskusCheckout(): MaksekeskusCheckoutInstance | undefined {
  return (window as unknown as { Maksekeskus?: MaksekeskusGlobal }).Maksekeskus?.Checkout;
}

async function ensureMakeCommerceCheckoutReady(): Promise<MaksekeskusCheckoutInstance> {
  const ready = getMaksekeskusCheckout();
  if (ready && typeof ready.showModal === 'function' && typeof ready.open === 'function') {
    return ready;
  }

  const { publicKey, checkoutScriptUrl } = getMakeCommerceConfig();
  if (!publicKey) {
    throw new Error('Trūkst MakeCommerce publiskās atslēgas (VITE_MAKECOMMERCE_PUBLIC_KEY).');
  }

  // Ensure global callback placeholders exist before script init validation runs
  const win = window as unknown as Record<string, unknown>;
  if (typeof win[MC_COMPLETED_CB] !== 'function') {
    win[MC_COMPLETED_CB] = () => {};
  }
  if (typeof win[MC_CANCELLED_CB] !== 'function') {
    win[MC_CANCELLED_CB] = () => {};
  }

  const existingForm = document.getElementById('ventvelo-mc-checkout-form');
  if (!existingForm) {
    const form = document.createElement('form');
    form.id = 'ventvelo-mc-checkout-form';
    form.style.display = 'none';
    form.setAttribute('aria-hidden', 'true');

    const script = document.createElement('script');
    script.src = checkoutScriptUrl;
    script.async = true;
    script.setAttribute('data-key', publicKey);
    script.setAttribute('data-no-conflict', 'false');
    script.setAttribute('data-locale', 'lv');
    script.setAttribute('data-completed', MC_COMPLETED_CB);
    script.setAttribute('data-cancelled', MC_CANCELLED_CB);

    form.appendChild(script);
    document.body.appendChild(form);
  }

  return new Promise<MaksekeskusCheckoutInstance>((resolve, reject) => {
    const started = Date.now();
    const timer = window.setInterval(() => {
      const inst = getMaksekeskusCheckout();
      // Wait until the real v37 bundle replaces the lightweight bootstrap stub (showModal exists)
      if (inst && typeof inst.showModal === 'function' && typeof inst.open === 'function') {
        window.clearInterval(timer);
        resolve(inst);
        return;
      }
      if (Date.now() - started > 10000) {
        window.clearInterval(timer);
        reject(
          new Error(
            'Neizdevās ielādēt MakeCommerce kartes maksājumu logu. Pārbaudiet savienojumu vai reklāmu bloķētāju.'
          )
        );
      }
    }, 40);
  });
}

export async function openMakeCommerceCardCheckout(params: {
  transactionId: string;
  amountEur: number;
  currency?: string;
  email: string;
}): Promise<{ token?: string; transactionId: string; status?: string }> {
  const { publicKey } = getMakeCommerceConfig();
  const checkout = await ensureMakeCommerceCheckoutReady();

  return new Promise((resolve, reject) => {
    let settled = false;
    const win = window as unknown as Record<string, unknown>;

    win[MC_COMPLETED_CB] = (data?: {
      token?: string;
      paymentToken?: string;
      id?: string;
      transaction?: string;
      status?: string;
      payment?: { status?: string };
    }) => {
      if (settled) return;
      settled = true;
      const token = data?.token || data?.paymentToken || '';
      const status = data?.payment?.status || data?.status;
      resolve({
        token: token || undefined,
        transactionId: data?.transaction || data?.id || params.transactionId,
        status,
      });
    };

    win[MC_CANCELLED_CB] = () => {
      if (settled) return;
      settled = true;
      reject(new Error('Kartes maksājums tika atcelts vai logs tika aizvērts.'));
    };

    try {
      // Re-attach postMessage listener in case a previous modal close detached it
      checkout.messageListener?.(true);
      checkout.open?.({
        key: publicKey,
        transaction: params.transactionId,
        email: params.email,
        locale: 'lv',
        noConflict: false,
        completed: MC_COMPLETED_CB,
        cancelled: MC_CANCELLED_CB,
      });
    } catch (err) {
      if (!settled) {
        settled = true;
        reject(err instanceof Error ? err : new Error('Neizdevās atvērt MakeCommerce kartes logu.'));
      }
    }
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

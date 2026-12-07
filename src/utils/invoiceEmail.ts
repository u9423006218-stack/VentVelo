import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces';

let pdfFontsInitialized = false;

function ensurePdfFonts(): void {
  if (pdfFontsInitialized) return;
  const fontMap = (pdfFonts as { pdfMake?: { vfs?: Record<string, string> } })?.pdfMake?.vfs || pdfFonts;
  if (typeof pdfMake.addVirtualFileSystem === 'function') {
    pdfMake.addVirtualFileSystem(fontMap as Record<string, string>);
  }
  pdfFontsInitialized = true;
}

export interface InvoiceItemInput {
  name: string;
  details?: string;
  quantity: number;
  unitPriceFormatted: string;
  lineTotalFormatted: string;
}

export interface InvoiceDispatchPayload {
  orderNumber: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string;
  deliveryLabel: string;
  paymentMethodLabel: string;
  items: InvoiceItemInput[];
  subtotalFormatted: string;
  discountFormatted?: string;
  shippingFormatted: string;
  totalFormatted: string;
  notes?: string;
  kind?: 'order' | 'service';
}

export interface InvoiceDispatchResult {
  ok: boolean;
  customerIncluded: boolean;
  needsActivation?: boolean;
  providerUnavailable?: boolean;
  errorMessage?: string;
}

export const STORE_OFFICIAL_EMAIL = 'ventspilsvelo@gmail.com';
const FORMSUBMIT_STANDARD_URL = `https://formsubmit.co/${STORE_OFFICIAL_EMAIL}`;
const FORMSUBMIT_AJAX_URL = `https://formsubmit.co/ajax/${STORE_OFFICIAL_EMAIL}`;
const EMAILJS_REST_URL = 'https://api.emailjs.com/api/v1.0/email/send';

const EMAIL_WEBHOOK_URL = (import.meta.env.VITE_EMAIL_WEBHOOK_URL || '').trim();
const EMAILJS_SERVICE_ID = (import.meta.env.VITE_EMAILJS_SERVICE_ID || '').trim();
const EMAILJS_TEMPLATE_ID = (import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '').trim();
const EMAILJS_PUBLIC_KEY = (import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '').trim();

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildPdfDocDefinition(payload: InvoiceDispatchPayload): TDocumentDefinitions {
  const itemRows: Content[][] = [
    [
      { text: 'Prece / Pakalpojums', style: 'tableHeader' },
      { text: 'Daudz.', style: 'tableHeader', alignment: 'center' },
      { text: 'Cena', style: 'tableHeader', alignment: 'right' },
      { text: 'Summa', style: 'tableHeader', alignment: 'right' },
    ],
    ...payload.items.map((item): Content[] => {
      const itemStack: Content[] = [
        { text: item.name, bold: true, fontSize: 10, color: '#1c1917' },
      ];
      if (item.details) {
        itemStack.push({
          text: item.details,
          fontSize: 8.5,
          color: '#57534e',
          margin: [0, 2, 0, 0],
        });
      }

      return [
        { stack: itemStack },
        { text: String(item.quantity), alignment: 'center', fontSize: 10, color: '#292524' },
        { text: item.unitPriceFormatted, alignment: 'right', fontSize: 10, color: '#44403c' },
        { text: item.lineTotalFormatted, alignment: 'right', bold: true, fontSize: 10, color: '#1c1917' },
      ];
    }),
  ];

  const summaryRows: Content[][] = [
    [
      { text: 'Starpsumma:', fontSize: 10, color: '#57534e' },
      { text: payload.subtotalFormatted, fontSize: 10, bold: true, alignment: 'right', color: '#1c1917' },
    ],
  ];

  if (payload.discountFormatted) {
    summaryRows.push([
      { text: 'Atlaide:', fontSize: 10, color: '#047857' },
      { text: `-${payload.discountFormatted}`, fontSize: 10, bold: true, alignment: 'right', color: '#047857' },
    ]);
  }

  summaryRows.push([
    { text: payload.kind === 'service' ? 'Loģistika / Izbraukums:' : 'Piegāde:', fontSize: 10, color: '#57534e' },
    { text: payload.shippingFormatted, fontSize: 10, bold: true, alignment: 'right', color: '#1c1917' },
  ]);

  summaryRows.push([
    { text: 'Kopā apmaksai (ar PVN):', fontSize: 12, bold: true, color: '#0c0a09', margin: [0, 4, 0, 0] },
    { text: payload.totalFormatted, fontSize: 13, bold: true, alignment: 'right', color: '#0c0a09', margin: [0, 4, 0, 0] },
  ]);

  const content: Content[] = [
    {
      table: {
        widths: ['*', 'auto'],
        body: [
          [
            {
              stack: [
                {
                  text: [
                    { text: 'Vent', color: '#f59e0b', bold: true },
                    { text: 'Velo', color: '#ffffff', bold: true },
                  ],
                  fontSize: 22,
                },
                {
                  text: 'SIA "RGS6" (VentVelo) · Reģ. Nr. 40103846622 · PVN LV40103846622',
                  fontSize: 9.5,
                  color: '#d6d3d1',
                  margin: [0, 3, 0, 0],
                },
                {
                  text: 'Veikals: Rindas iela 44, Ventspils · Jur. adr.: "Olīva", Usmas pag., LV-3619 · +371 27 583 888',
                  fontSize: 8.5,
                  color: '#a8a29e',
                  margin: [0, 2, 0, 0],
                },
              ],
              fillColor: '#1c1917',
              margin: [14, 14, 14, 14],
            },
            {
              stack: [
                {
                  text: payload.kind === 'service' ? 'SERVISA RĒĶINS / TĀME' : 'ELEKTRONISKAIS RĒĶINS',
                  fontSize: 9,
                  bold: true,
                  color: '#fbbf24',
                  alignment: 'right',
                },
                {
                  text: `#${payload.orderNumber}`,
                  fontSize: 16,
                  bold: true,
                  color: '#ffffff',
                  alignment: 'right',
                  margin: [0, 4, 0, 0],
                },
                {
                  text: `Datums: ${payload.createdAt}`,
                  fontSize: 9,
                  color: '#d6d3d1',
                  alignment: 'right',
                  margin: [0, 4, 0, 0],
                },
              ],
              fillColor: '#1c1917',
              margin: [14, 14, 14, 14],
            },
          ],
        ],
      },
      layout: 'noBorders',
      margin: [0, 0, 0, 18],
    },
    {
      columns: [
        {
          width: '*',
          stack: [
            { text: 'SAŅĒMĒJS / KLIENTS', fontSize: 8.5, bold: true, color: '#78716c', margin: [0, 0, 0, 4] },
            { text: payload.customerName, bold: true, fontSize: 11 },
            { text: `E-pasts: ${payload.customerEmail || 'Nav norādīts'}`, fontSize: 9.5, color: '#44403c', margin: [0, 2, 0, 0] },
            { text: `Tālrunis: ${payload.customerPhone || 'Nav norādīts'}`, fontSize: 9.5, color: '#44403c', margin: [0, 2, 0, 0] },
          ],
        },
        {
          width: '*',
          stack: [
            { text: 'PIEGĀDE UN APMAKSA', fontSize: 8.5, bold: true, color: '#78716c', margin: [0, 0, 0, 4] },
            { text: payload.deliveryLabel, bold: true, fontSize: 10 },
            { text: `Adrese: ${payload.address}`, fontSize: 9.5, color: '#44403c', margin: [0, 2, 0, 0] },
            { text: `Apmaksa: ${payload.paymentMethodLabel}`, fontSize: 9.5, color: '#44403c', margin: [0, 2, 0, 0] },
          ],
        },
      ],
      columnGap: 20,
      margin: [0, 0, 0, 18],
    },
  ];

  if (payload.notes) {
    content.push({
      table: {
        widths: ['*'],
        body: [
          [
            {
              text: `Piezīmes: ${payload.notes}`,
              fontSize: 9,
              color: '#44403c',
              fillColor: '#fafaf9',
              margin: [10, 8, 10, 8],
            },
          ],
        ],
      },
      layout: {
        hLineColor: () => '#e7e5e4',
        vLineColor: () => '#e7e5e4',
      },
      margin: [0, 0, 0, 16],
    });
  }

  content.push(
    {
      table: {
        headerRows: 1,
        widths: ['*', 45, 70, 75],
        body: itemRows,
      },
      layout: {
        fillColor: (rowIndex: number) => (rowIndex === 0 ? '#f5f5f4' : null),
        hLineColor: (i: number) => (i === 1 ? '#1c1917' : '#e7e5e4'),
        vLineWidth: () => 0,
        paddingTop: () => 8,
        paddingBottom: () => 8,
        paddingLeft: () => 6,
        paddingRight: () => 6,
      },
      margin: [0, 0, 0, 16],
    },
    {
      columns: [
        { width: '*', text: '' },
        {
          width: 240,
          table: {
            widths: ['*', 'auto'],
            body: summaryRows,
          },
          layout: {
            hLineWidth: (i: number) => (i === summaryRows.length - 1 ? 1 : 0),
            vLineWidth: () => 0,
            hLineColor: () => '#1c1917',
            paddingTop: () => 4,
            paddingBottom: () => 4,
          },
        },
      ],
      margin: [0, 0, 0, 26],
    },
    {
      text: 'Paldies par uzticību VentVelo! Jautājumu gadījumā sazinieties ar meistaru Raivi pa tālruni +371 27 583 888 vai e-pastā ventspilsvelo@gmail.com.',
      fontSize: 9,
      color: '#78716c',
      margin: [0, 12, 0, 0],
    }
  );

  return {
    pageSize: 'A4',
    pageMargins: [40, 40, 40, 50],
    defaultStyle: {
      font: 'Roboto',
      fontSize: 10,
      color: '#1c1917',
    },
    content,
    styles: {
      tableHeader: {
        bold: true,
        fontSize: 9,
        color: '#44403c',
      },
    },
  };
}

export async function generateInvoicePdfBlob(payload: InvoiceDispatchPayload): Promise<Blob> {
  ensurePdfFonts();
  const docDef = buildPdfDocDefinition(payload);
  return pdfMake.createPdf(docDef).getBlob();
}

export async function downloadInvoicePdf(payload: InvoiceDispatchPayload): Promise<void> {
  ensurePdfFonts();
  const docDef = buildPdfDocDefinition(payload);
  const filePrefix = payload.kind === 'service' ? 'VentVelo-Serviss' : 'VentVelo-Rekins';
  await pdfMake.createPdf(docDef).download(`${filePrefix}-${payload.orderNumber}.pdf`);
}

export function buildInvoiceHtml(payload: InvoiceDispatchPayload): string {
  const safeName = escapeHtml(payload.customerName);
  const safeEmail = escapeHtml(payload.customerEmail || 'Nav norādīts');
  const safePhone = escapeHtml(payload.customerPhone || 'Nav norādīts');
  const safeAddress = escapeHtml(payload.address);
  const safeDelivery = escapeHtml(payload.deliveryLabel);
  const safePayment = escapeHtml(payload.paymentMethodLabel);
  const safeOrderNo = escapeHtml(payload.orderNumber);
  const safeDate = escapeHtml(payload.createdAt);

  const itemRows = payload.items
    .map(
      (item) => `
      <tr>
        <td style="padding: 10px 8px; border-bottom: 1px solid #e7e5e4; vertical-align: top;">
          <div style="font-weight: 600; color: #1c1917;">${escapeHtml(item.name)}</div>
          ${item.details ? `<div style="font-size: 12px; color: #57534e; margin-top: 2px;">${escapeHtml(item.details)}</div>` : ''}
        </td>
        <td style="padding: 10px 8px; border-bottom: 1px solid #e7e5e4; text-align: center; color: #44403c;">${item.quantity}</td>
        <td style="padding: 10px 8px; border-bottom: 1px solid #e7e5e4; text-align: right; font-family: monospace; font-weight: 600; color: #1c1917;">${escapeHtml(item.lineTotalFormatted)}</td>
      </tr>
    `
    )
    .join('');

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 640px; margin: 0 auto; color: #1c1917; line-height: 1.55; background: #ffffff; border: 1px solid #e7e5e4; border-radius: 10px; overflow: hidden;">
      <div style="background-color: #1c1917; padding: 22px 24px; color: #ffffff;">
        <div style="display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px;">
          <div>
            <div style="font-size: 20px; font-weight: 800; letter-spacing: -0.4px;"><span style="color: #f59e0b;">Vent</span>Velo</div>
            <div style="font-size: 12px; color: #a8a29e; margin-top: 2px;">SIA "RGS6" (VentVelo) · Reģ. Nr. 40103846622 · PVN LV40103846622 · Rindas iela 44, Ventspils · +371 27 583 888</div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 12px; text-transform: uppercase; color: #fbbf24; font-weight: 700;">${payload.kind === 'service' ? 'Servisa tāme / Rēķins' : 'Elektroniskais rēķins'}</div>
            <div style="font-size: 15px; font-weight: 700; font-family: monospace;">#${safeOrderNo}</div>
          </div>
        </div>
      </div>

      <div style="padding: 24px;">
        <p style="margin: 0 0 16px; font-size: 14px;">
          Labdien, <strong>${safeName}</strong>! ${
            payload.kind === 'service'
              ? 'Paldies par servisa pieteikumu VentVelo.'
              : 'Paldies par pasūtījumu VentVelo.'
          } Zemāk pievienots Jūsu darījuma kopsavilkums (kopija automātiski nosūtīta arī veikalam <strong>${STORE_OFFICIAL_EMAIL}</strong>).
        </p>

        <div style="background: #fafaf9; border: 1px solid #e7e5e4; border-radius: 8px; padding: 14px 16px; margin-bottom: 18px; font-size: 13px;">
          <div><strong>Datums:</strong> ${safeDate}</div>
          <div><strong>Klients:</strong> ${safeName}</div>
          <div><strong>E-pasts:</strong> ${safeEmail} · <strong>Tālrunis:</strong> ${safePhone}</div>
          <div><strong>Piegādes veids:</strong> ${safeDelivery}</div>
          <div><strong>Adrese / Saņemšana:</strong> ${safeAddress}</div>
          <div><strong>Apmaksas veids:</strong> ${safePayment}</div>
          ${payload.notes ? `<div><strong>Piezīmes:</strong> ${escapeHtml(payload.notes)}</div>` : ''}
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 16px;">
          <thead>
            <tr style="background: #f5f5f4; text-align: left;">
              <th style="padding: 9px 8px; border-bottom: 2px solid #d6d3d1;">Prece / Pakalpojums</th>
              <th style="padding: 9px 8px; border-bottom: 2px solid #d6d3d1; text-align: center;">Daudz.</th>
              <th style="padding: 9px 8px; border-bottom: 2px solid #d6d3d1; text-align: right;">Summa</th>
            </tr>
          </thead>
          <tbody>
            ${itemRows}
          </tbody>
        </table>

        <div style="border-top: 2px solid #1c1917; padding-top: 12px; font-size: 13px; max-width: 280px; margin-left: auto;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 4px; color: #57534e;">
            <span>Starpsumma:</span>
            <span style="font-family: monospace; font-weight: 600;">${escapeHtml(payload.subtotalFormatted)}</span>
          </div>
          ${
            payload.discountFormatted
              ? `<div style="display: flex; justify-content: space-between; margin-bottom: 4px; color: #047857;">
                  <span>Atlaide:</span>
                  <span style="font-family: monospace; font-weight: 600;">-${escapeHtml(payload.discountFormatted)}</span>
                </div>`
              : ''
          }
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px; color: #57534e;">
            <span>Piegāde:</span>
            <span style="font-family: monospace; font-weight: 600;">${escapeHtml(payload.shippingFormatted)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 16px; font-weight: 800; color: #0c0a09; border-top: 1px solid #e7e5e4; padding-top: 8px;">
            <span>Kopā (ar PVN):</span>
            <span style="font-family: monospace;">${escapeHtml(payload.totalFormatted)}</span>
          </div>
        </div>

        <p style="margin: 22px 0 0; font-size: 12px; color: #78716c; border-top: 1px solid #f5f5f4; padding-top: 14px;">
          Jautājumu gadījumā sazinieties ar meistaru Raivi: <strong>+371 27 583 888</strong> vai <strong>${STORE_OFFICIAL_EMAIL}</strong>.
        </p>
      </div>
    </div>
  `;
}

function buildFormPayloadFields(payload: InvoiceDispatchPayload): {
  fields: Record<string, string>;
  shouldCcCustomer: boolean;
} {
  const trimmedCustomerEmail = payload.customerEmail.trim();
  const hasValidCustomerEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedCustomerEmail);
  const shouldCcCustomer =
    hasValidCustomerEmail && trimmedCustomerEmail.toLowerCase() !== STORE_OFFICIAL_EMAIL;

  const itemsText = payload.items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.name}${item.details ? ` (${item.details})` : ''} × ${item.quantity} = ${item.lineTotalFormatted}`
    )
    .join('\n');

  const isService = payload.kind === 'service';
  const fields: Record<string, string> = {
    _subject: isService
      ? `VentVelo Servisa pieteikums #${payload.orderNumber} — ${payload.customerName} (${payload.totalFormatted})`
      : `VentVelo Rēķins #${payload.orderNumber} — ${payload.customerName} (${payload.totalFormatted})`,
    _template: 'box',
    _captcha: 'false',
    [isService ? 'Servisa pieteikuma Nr.' : 'Rēķina numurs']: `#${payload.orderNumber}`,
    Datums: payload.createdAt,
    Klients: payload.customerName,
    'Klienta e-pasts': trimmedCustomerEmail || 'Nav norādīts',
    'Klienta tālrunis': payload.customerPhone || 'Nav norādīts',
    'Preces un pakalpojumi': itemsText,
    Starpsumma: payload.subtotalFormatted,
    ...(payload.discountFormatted ? { Atlaide: `-${payload.discountFormatted}` } : {}),
    [isService ? 'Nodošana / Loģistika' : 'Piegāde']: `${payload.deliveryLabel} (${payload.shippingFormatted})`,
    [isService ? 'Savākšanas / Darbnīcas adrese' : 'Piegādes adrese']: payload.address,
    'Apmaksas veids': payload.paymentMethodLabel,
    'Kopā apmaksai (ar PVN)': payload.totalFormatted,
    ...(payload.notes ? { Piezīmes: payload.notes } : {}),
    Pārdevējs: `SIA "RGS6" (VentVelo) · Reģ. Nr. 40103846622 · PVN LV40103846622 · Rindas iela 44, Ventspils · +371 27 583 888 · ${STORE_OFFICIAL_EMAIL}`,
  };

  if (shouldCcCustomer) {
    fields._cc = trimmedCustomerEmail;
    fields._replyto = trimmedCustomerEmail;
  }

  return { fields, shouldCcCustomer };
}

export function submitViaStandardForm(payload: InvoiceDispatchPayload): void {
  const { fields } = buildFormPayloadFields(payload);
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = FORMSUBMIT_STANDARD_URL;
  form.target = '_blank';
  form.style.display = 'none';

  Object.entries(fields).forEach(([key, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = key;
    input.value = value;
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
  document.body.removeChild(form);
}

export function buildMailtoHref(payload: InvoiceDispatchPayload): string {
  const isService = payload.kind === 'service';
  const trimmedCustomerEmail = payload.customerEmail.trim();
  const hasValidCustomerEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedCustomerEmail);
  const subject = isService
    ? `VentVelo Servisa pieteikums #${payload.orderNumber} — ${payload.customerName} (${payload.totalFormatted})`
    : `VentVelo Pasūtījums #${payload.orderNumber} — ${payload.customerName} (${payload.totalFormatted})`;

  const itemsText = payload.items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.name}${item.details ? ` (${item.details})` : ''} x${item.quantity} = ${item.lineTotalFormatted}`
    )
    .join('\n');

  const bodyLines = [
    isService ? `SERVISA PIETEIKUMS #${payload.orderNumber}` : `PASŪTĪJUMS #${payload.orderNumber}`,
    `Datums: ${payload.createdAt}`,
    `Klients: ${payload.customerName}`,
    `E-pasts: ${trimmedCustomerEmail || 'Nav norādīts'}`,
    `Tālrunis: ${payload.customerPhone || 'Nav norādīts'}`,
    `Loģistika / Piegāde: ${payload.deliveryLabel} (${payload.shippingFormatted})`,
    `Adrese: ${payload.address}`,
    `Apmaksa: ${payload.paymentMethodLabel}`,
    '',
    'Pozīcijas:',
    itemsText,
    '',
    `Kopā (ar PVN): ${payload.totalFormatted}`,
    payload.notes ? `Piezīmes: ${payload.notes}` : '',
  ]
    .filter((line) => line !== undefined)
    .join('\n');

  const params = new URLSearchParams();
  if (hasValidCustomerEmail && trimmedCustomerEmail.toLowerCase() !== STORE_OFFICIAL_EMAIL) {
    params.set('cc', trimmedCustomerEmail);
  }
  params.set('subject', subject);
  params.set('body', bodyLines.slice(0, 1750));

  return `mailto:${STORE_OFFICIAL_EMAIL}?${params.toString().replace(/\+/g, '%20')}`;
}

async function blobToBase64(blob: Blob): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        const commaIndex = reader.result.indexOf(',');
        resolve(commaIndex >= 0 ? reader.result.slice(commaIndex + 1) : reader.result);
      } else {
        resolve(null);
      }
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

async function sendViaWebhook(
  payload: InvoiceDispatchPayload,
  fields: Record<string, string>,
  shouldCcCustomer: boolean,
  pdfBlob: Blob | null
): Promise<InvoiceDispatchResult> {
  const isService = payload.kind === 'service';
  const pdfBase64 = pdfBlob ? await blobToBase64(pdfBlob) : null;
  const pdfPrefix = isService ? 'VentVelo-Serviss' : 'VentVelo-Rekins';

  const body = {
    storeEmail: STORE_OFFICIAL_EMAIL,
    customerEmail: shouldCcCustomer ? payload.customerEmail.trim() : '',
    subject: fields._subject,
    htmlBody: buildInvoiceHtml(payload),
    textBody: Object.entries(fields)
      .filter(([k]) => !k.startsWith('_'))
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n'),
    pdfFilename: pdfBase64 ? `${pdfPrefix}-${payload.orderNumber}.pdf` : undefined,
    pdfBase64: pdfBase64 || undefined,
    orderNumber: payload.orderNumber,
    kind: payload.kind || 'order',
  };

  try {
    const response = await fetch(EMAIL_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      return {
        ok: false,
        customerIncluded: shouldCcCustomer,
        providerUnavailable: response.status >= 500,
        errorMessage: `Webhook HTTP ${response.status}`,
      };
    }

    const result = await response.json().catch(() => ({ ok: true }));
    if (result && result.ok === false) {
      return {
        ok: false,
        customerIncluded: shouldCcCustomer,
        errorMessage: typeof result.error === 'string' ? result.error : 'Webhook kļūda',
      };
    }

    return {
      ok: true,
      customerIncluded: shouldCcCustomer,
    };
  } catch (err) {
    return {
      ok: false,
      customerIncluded: shouldCcCustomer,
      providerUnavailable: true,
      errorMessage: err instanceof Error ? err.message : 'Tīkla kļūda',
    };
  }
}

async function sendViaEmailJs(
  payload: InvoiceDispatchPayload,
  fields: Record<string, string>,
  shouldCcCustomer: boolean
): Promise<InvoiceDispatchResult> {
  const trimmedCustomerEmail = payload.customerEmail.trim();
  const baseParams = {
    subject: fields._subject,
    order_number: payload.orderNumber,
    created_at: payload.createdAt,
    customer_name: payload.customerName,
    customer_email: trimmedCustomerEmail || 'Nav norādīts',
    customer_phone: payload.customerPhone || 'Nav norādīts',
    delivery: `${payload.deliveryLabel} (${payload.shippingFormatted})`,
    address: payload.address,
    payment_method: payload.paymentMethodLabel,
    items_text: fields['Preces un pakalpojumi'],
    total: payload.totalFormatted,
    notes: payload.notes || '',
    html_message: buildInvoiceHtml(payload),
    reply_to: shouldCcCustomer ? trimmedCustomerEmail : STORE_OFFICIAL_EMAIL,
  };

  const sendOne = async (recipientEmail: string) => {
    const response = await fetch(EMAILJS_REST_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE_ID,
        template_id: EMAILJS_TEMPLATE_ID,
        user_id: EMAILJS_PUBLIC_KEY,
        template_params: {
          ...baseParams,
          to_email: recipientEmail,
        },
      }),
    });
    return response;
  };

  try {
    const storeRes = await sendOne(STORE_OFFICIAL_EMAIL);
    if (!storeRes.ok) {
      return {
        ok: false,
        customerIncluded: shouldCcCustomer,
        providerUnavailable: storeRes.status >= 500,
        errorMessage: `EmailJS HTTP ${storeRes.status}`,
      };
    }

    if (shouldCcCustomer) {
      const custRes = await sendOne(trimmedCustomerEmail);
      if (!custRes.ok) {
        return {
          ok: false,
          customerIncluded: false,
          errorMessage: `EmailJS klienta kopija HTTP ${custRes.status}`,
        };
      }
    }

    return {
      ok: true,
      customerIncluded: shouldCcCustomer,
    };
  } catch (err) {
    return {
      ok: false,
      customerIncluded: shouldCcCustomer,
      providerUnavailable: true,
      errorMessage: err instanceof Error ? err.message : 'Tīkla kļūda',
    };
  }
}

export async function sendInvoiceEmails(payload: InvoiceDispatchPayload): Promise<InvoiceDispatchResult> {
  const { fields, shouldCcCustomer } = buildFormPayloadFields(payload);

  let pdfBlob: Blob | null = null;
  try {
    pdfBlob = await generateInvoicePdfBlob(payload);
  } catch {
    pdfBlob = null;
  }

  if (EMAIL_WEBHOOK_URL) {
    return sendViaWebhook(payload, fields, shouldCcCustomer, pdfBlob);
  }

  if (EMAILJS_SERVICE_ID && EMAILJS_TEMPLATE_ID && EMAILJS_PUBLIC_KEY) {
    return sendViaEmailJs(payload, fields, shouldCcCustomer);
  }

  const sendJsonPayload = async () => {
    return fetch(FORMSUBMIT_AJAX_URL, {
      method: 'POST',
      mode: 'cors',
      referrerPolicy: 'origin-when-cross-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(fields),
    });
  };

  const parseFormSubmitResponse = async (res: Response) => {
    const data = await res.json().catch(() => null);
    const isSuccess = data?.success === 'true' || data?.success === true;
    const message = typeof data?.message === 'string' ? data.message : '';
    const isActivationNeeded = /activat/i.test(message);
    return { isSuccess, message, isActivationNeeded };
  };

  try {
    let response: Response;
    let parsed: { isSuccess: boolean; message: string; isActivationNeeded: boolean };

    if (pdfBlob) {
      const formData = new FormData();
      Object.entries(fields).forEach(([key, value]) => {
        formData.append(key, value);
      });
      const pdfPrefix = payload.kind === 'service' ? 'VentVelo-Serviss' : 'VentVelo-Rekins';
      formData.append('attachment', pdfBlob, `${pdfPrefix}-${payload.orderNumber}.pdf`);

      response = await fetch(FORMSUBMIT_AJAX_URL, {
        method: 'POST',
        mode: 'cors',
        referrerPolicy: 'origin-when-cross-origin',
        headers: {
          Accept: 'application/json',
        },
        body: formData,
      });

      parsed = await parseFormSubmitResponse(response);

      if ((!response.ok || !parsed.isSuccess) && !parsed.isActivationNeeded) {
        response = await sendJsonPayload();
        parsed = await parseFormSubmitResponse(response);
      }
    } else {
      response = await sendJsonPayload();
      parsed = await parseFormSubmitResponse(response);
    }

    if (!response.ok || !parsed.isSuccess) {
      return {
        ok: false,
        customerIncluded: shouldCcCustomer,
        needsActivation: parsed.isActivationNeeded,
        providerUnavailable: response.status >= 500,
        errorMessage: parsed.message || `HTTP ${response.status}`,
      };
    }

    return {
      ok: true,
      customerIncluded: shouldCcCustomer,
    };
  } catch (err) {
    return {
      ok: false,
      customerIncluded: shouldCcCustomer,
      providerUnavailable: true,
      errorMessage: err instanceof Error ? err.message : 'Tīkla kļūda',
    };
  }
}

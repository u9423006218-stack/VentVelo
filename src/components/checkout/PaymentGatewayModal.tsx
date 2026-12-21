import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ENABLE_CARD_PAYMENTS, ENABLE_INCREDIT_LEASING } from '../../config/features';
import { INCREDIT_CONSENT_TEXT, INCREDIT_CREDIT_HOURS, INCREDIT_MANDATORY_WARNING, INCREDIT_REPRESENTATIVE_EXAMPLE } from '../../config/incredit';
import { buildIncreditPopupUrl, IncreditWidget } from '../common/IncreditWidget';
import { CartItem, OrderRecord } from '../../types';
import { BikeImage } from '../common/BikeImage';
import {
  buildMailtoHref,
  downloadInvoicePdf,
  InvoiceDispatchPayload,
  sendInvoiceEmails,
  STORE_OFFICIAL_EMAIL,
  submitViaStandardForm,
} from '../../utils/invoiceEmail';
import {
  completeMakeCommerceCardPayment,
  createMakeCommerceTransaction,
  findBanklinkUrl,
  findMakeCommerceCardFallbackUrl,
  hasMakeCommerceCardsEnabled,
  isMakeCommerceConfigured,
  openMakeCommerceCardCheckout,
  savePendingMakeCommerceOrder,
} from '../../utils/makecommerce';
import {
  ArrowRight,
  Building,
  Check,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Download,
  Lock,
  Mail,
  MapPin,
  Pencil,
  ShieldCheck,
  Tag,
  Truck,
  X,
} from 'lucide-react';

type CheckoutStep = 1 | 2 | 3 | 4;
type PaymentMethodType = 'incredit' | 'card' | 'banklink';
type DeliveryOptionId = 'store_pickup' | 'van_ventspils' | 'van_usma' | 'van_talsi' | 'van_stende' | 'service_included';

interface DeliveryOptionConfig {
  id: DeliveryOptionId;
  title: string;
  subtitle: string;
  baseFeeEur: number;
  freeThresholdEur: number | null;
  methodType: 'store_pickup' | 'van_delivery';
}

const DELIVERY_OPTIONS: DeliveryOptionConfig[] = [
  {
    id: 'store_pickup',
    title: 'Saņemšana VentVelo veikalā (Rindas iela 44, Ventspils)',
    subtitle: 'Pārbaudīts un gatavs · Darba dienās 10:00–18:00, Sestd. 10:00–15:00',
    baseFeeEur: 0,
    freeThresholdEur: null,
    methodType: 'store_pickup',
  },
  {
    id: 'van_ventspils',
    title: 'VentVelo servisa busa piegāde Ventspilī un novadā',
    subtitle: 'Bezmaksas izbraukums līdz mājas durvīm Ventspilī un Pārventā · 1 darba dienas laikā',
    baseFeeEur: 0,
    freeThresholdEur: null,
    methodType: 'van_delivery',
  },
  {
    id: 'van_usma',
    title: 'VentVelo servisa busa piegāde uz Usmu',
    subtitle: 'Bezmaksas izbraukums Pirmd., Trešd., Piektd. · Arī viesu namiem un kempingiem',
    baseFeeEur: 0,
    freeThresholdEur: null,
    methodType: 'van_delivery',
  },
  {
    id: 'van_talsi',
    title: 'VentVelo servisa busa piegāde Talsu rajonā',
    subtitle: 'Bezmaksas izbraukums Otrd. un Ceturtd. · Talsi, Pastende, Sabile un Talsu novads',
    baseFeeEur: 0,
    freeThresholdEur: null,
    methodType: 'van_delivery',
  },
  {
    id: 'van_stende',
    title: 'VentVelo servisa busa piegāde uz Stendi',
    subtitle: 'Bezmaksas izbraukums Otrd. un Ceturtd. · Stende, Dižstende un tuvākā apkārtne',
    baseFeeEur: 0,
    freeThresholdEur: null,
    methodType: 'van_delivery',
  },
];

export const PaymentGatewayModal: React.FC = () => {
  const {
    isCheckoutModalOpen,
    setIsCheckoutModalOpen,
    checkoutPayload,
    currency,
    formatPrice,
    addOrder,
    clearCart,
    cart,
    openSecurityModal,
    showToast,
  } = useApp();

  // Stepper & Accordion State
  const [activeStep, setActiveStep] = useState<CheckoutStep>(1);
  const [unlockedStep, setUnlockedStep] = useState<CheckoutStep>(1);
  const [stepError, setStepError] = useState<string | null>(null);
  const [showOrderItems, setShowOrderItems] = useState<boolean>(true);

  // Step 1: Personīgā informācija
  const [customerType, setCustomerType] = useState<'private' | 'company'>('private');
  const [companyName, setCompanyName] = useState('');
  const [companyRegNo, setCompanyRegNo] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [newsletterOptIn, setNewsletterOptIn] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Step 2: Piegādes adrese
  const [addressMode, setAddressMode] = useState<'address' | 'store'>('address');
  const [streetAddress, setStreetAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');

  // Step 3: Piegādes veids
  const [deliveryOptionId, setDeliveryOptionId] = useState<DeliveryOptionId>('store_pickup');

  // Step 4: Maksājums
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('banklink');
  const [selectedBank, setSelectedBank] = useState<
    'swedbank' | 'seb' | 'citadele' | 'luminor' | 'revolut' | 'other'
  >('swedbank');
  const [leaseTermMonths, setLeaseTermMonths] = useState<number>(24);
  const [firstPaymentEur, setFirstPaymentEur] = useState<number>(0);
  const [increditConsentAccepted, setIncreditConsentAccepted] = useState<boolean>(false);
  const makeCommerceReady = isMakeCommerceConfigured();

  // Promo code
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<'VENTVELO5' | null>(null);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);

  // Processing & Confirmation
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [lastInvoicePayload, setLastInvoicePayload] = useState<InvoiceDispatchPayload | null>(null);
  const [emailDispatchState, setEmailDispatchState] = useState<
    'idle' | 'sending' | 'sent' | 'needs_activation' | 'error'
  >('idle');
  const [emailProviderDown, setEmailProviderDown] = useState(false);

  // Reset form cleanly whenever modal opens with a payload
  useEffect(() => {
    if (!isCheckoutModalOpen || !checkoutPayload) return;

    setActiveStep(1);
    setUnlockedStep(1);
    setStepError(null);
    setIsProcessing(false);
    setIsSuccess(false);
    setConfirmedOrder(null);
    setLastInvoicePayload(null);
    setEmailDispatchState('idle');
    setEmailProviderDown(false);
    setPromoInput('');
    setAppliedPromo(null);
    setPromoMessage(null);
    setPaymentMethod('banklink');
    setFirstPaymentEur(0);
    setIncreditConsentAccepted(false);

    if (checkoutPayload.type === 'service' && checkoutPayload.data) {
      const job = checkoutPayload.data;
      const parts = String(job.customerName || '').trim().split(/\s+/);
      setCustomerType('private');
      setCompanyName('');
      setCompanyRegNo('');
      setFirstName(parts[0] || '');
      setLastName(parts.slice(1).join(' ') || '');
      setCustomerEmail(job.customerEmail || '');
      setCustomerPhone(job.customerPhone || '');
      setTermsAccepted(false);
      setNewsletterOptIn(false);
      setDeliveryOptionId('service_included');
      if (job.deliveryType === 'van_pickup' && job.pickupLocation) {
        setAddressMode('address');
        setStreetAddress(job.pickupLocation.address || '');
        setCity(job.pickupLocation.city || job.pickupLocation.region || '');
        setPostalCode(job.pickupLocation.postalCode || '');
        setDeliveryNotes(job.pickupLocation.notes || '');
      } else {
        setAddressMode('store');
        setDeliveryNotes('');
      }
    } else {
      setCustomerType('private');
      setCompanyName('');
      setCompanyRegNo('');
      setFirstName('');
      setLastName('');
      setCustomerEmail('');
      setCustomerPhone('');
      setTermsAccepted(false);
      setNewsletterOptIn(false);
      setAddressMode('address');
      setStreetAddress('');
      setCity('');
      setPostalCode('');
      setDeliveryNotes('');
      setDeliveryOptionId('store_pickup');
    }
  }, [isCheckoutModalOpen, checkoutPayload]);

  if (!isCheckoutModalOpen || !checkoutPayload) return null;

  const isRentalCheckout =
    checkoutPayload.type === 'rental' ||
    (checkoutPayload.type === 'cart' && cart.some((item) => item.type === 'rental'));

  const subtotalEur = Math.max(0, Math.round(checkoutPayload.totalEur));
  const discountEur = appliedPromo === 'VENTVELO5' ? Math.round(subtotalEur * 0.05) : 0;
  const afterDiscountEur = Math.max(0, subtotalEur - discountEur);

  const getShippingCost = (optId: DeliveryOptionId): number => {
    if (optId === 'service_included') return 0;
    const opt = DELIVERY_OPTIONS.find((o) => o.id === optId);
    if (!opt) return 0;
    if (opt.freeThresholdEur !== null && afterDiscountEur >= opt.freeThresholdEur) {
      return 0;
    }
    return opt.baseFeeEur;
  };

  const selectedDeliveryConfig =
    deliveryOptionId === 'service_included'
      ? {
          id: 'service_included' as const,
          title:
            checkoutPayload.data?.deliveryType === 'van_pickup'
              ? `Servisa busa piegāde (${checkoutPayload.data?.pickupLocation?.region || 'Ventspils'}) — iekļauta tāmē`
              : 'Darbnīcā Rindas ielā 44 — iekļauta tāmē',
          subtitle: 'Piegāde un izpilde saskaņota servisa pieteikumā',
          baseFeeEur: 0,
          freeThresholdEur: 0,
          methodType: (checkoutPayload.data?.deliveryType === 'van_pickup' ? 'van_delivery' : 'store_pickup') as
            | 'van_delivery'
            | 'store_pickup',
        }
      : DELIVERY_OPTIONS.find((o) => o.id === deliveryOptionId) || DELIVERY_OPTIONS[0];

  const shippingEur = unlockedStep >= 3 || activeStep >= 3 ? getShippingCost(deliveryOptionId) : 0;
  const grandTotalEur = Math.max(0, afterDiscountEur + shippingEur);

  // Financing calculations (Incredit)
  const clampedFirstPayment = Math.min(Math.max(0, Math.round(firstPaymentEur)), Math.max(0, grandTotalEur - 30));
  const financedAmountEur = Math.max(0, grandTotalEur - clampedFirstPayment);
  const monthlyIncreditEur = Math.max(10, Math.round(financedAmountEur / leaseTermMonths));

  // Right column summary line items
  const summaryItems: CartItem[] =
    checkoutPayload.type === 'cart'
      ? cart
      : checkoutPayload.type === 'single_bike'
        ? [
            {
              id: 'single_bike_preview',
              type: 'bike',
              productId: checkoutPayload.data?.id || 'bike',
              name: checkoutPayload.data?.name || checkoutPayload.title,
              priceEur: subtotalEur,
              quantity: 1,
              image: checkoutPayload.data?.image,
              details: `Izmērs: ${checkoutPayload.data?.selectedSize || 'Standarts'}${
                checkoutPayload.data?.assemblyOption === 'box'
                  ? ' · Kastē'
                  : ' · Meistara salikts (+€35) ar garantiju'
              }`,
            },
          ]
        : checkoutPayload.type === 'rental'
          ? [
              {
                id: 'rental_preview',
                type: 'rental',
                productId: checkoutPayload.data?.id || 'rental',
                name: checkoutPayload.title,
                priceEur: subtotalEur,
                quantity: 1,
                image: checkoutPayload.data?.image,
                details: `${checkoutPayload.data?.durationLabel || ''} · ${checkoutPayload.data?.startDate || ''}`,
              },
            ]
          : checkoutPayload.data?.servicePackage
            ? [
                {
                  id: 'service_pkg_preview',
                  type: 'service',
                  productId: checkoutPayload.data.servicePackage.id || 'service',
                  name: checkoutPayload.data.servicePackage.name,
                  priceEur: checkoutPayload.data.servicePackage.priceEur,
                  quantity: 1,
                  details: `${checkoutPayload.data.bikeModel || 'Velosipēda apkope'} · ${checkoutPayload.data.trackingCode || ''}`.trim(),
                },
                ...(Array.isArray(checkoutPayload.data.customRepairs)
                  ? checkoutPayload.data.customRepairs.map((c: { id: string; name: string; priceEur: number }) => ({
                      id: `service_custom_${c.id}`,
                      type: 'service' as const,
                      productId: c.id,
                      name: c.name,
                      priceEur: c.priceEur,
                      quantity: 1,
                    }))
                  : []),
                ...(checkoutPayload.data.deliveryType === 'van_pickup' &&
                (checkoutPayload.data.pickupLocation?.feeEur || 0) > 0
                  ? [
                      {
                        id: 'service_van_fee',
                        type: 'service' as const,
                        productId: 'van_fee',
                        name: `Servisa busa izbraukums (${checkoutPayload.data.pickupLocation?.region || 'Kurzeme'})`,
                        priceEur: checkoutPayload.data.pickupLocation.feeEur,
                        quantity: 1,
                      },
                    ]
                  : []),
              ]
            : [
                {
                  id: 'service_preview',
                  type: 'service',
                  productId: checkoutPayload.data?.id || 'service',
                  name: checkoutPayload.title,
                  priceEur: subtotalEur,
                  quantity: 1,
                  details: checkoutPayload.data?.bikeModel || 'Velosipēda apkope',
                },
              ];

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoMessage('Ievadi atlaides kodu, piemēram, VENTVELO5.');
      return;
    }
    if (code === 'VENTVELO5') {
      setAppliedPromo('VENTVELO5');
      setPromoMessage('Atlaide 5% apmērā piemērota!');
    } else {
      setPromoMessage('Nederīgs kods. Aktīvais kods: VENTVELO5 (-5%).');
    }
  };

  const handleStep1Continue = () => {
    setStepError(null);
    if (customerType === 'company' && !companyName.trim()) {
      setStepError('Lūdzu, norādi uzņēmuma nosaukumu.');
      return;
    }
    if (!firstName.trim() || !lastName.trim()) {
      setStepError('Lūdzu, ievadi vārdu un uzvārdu.');
      return;
    }
    if (!customerEmail.trim() || !customerEmail.includes('@')) {
      setStepError('Lūdzu, ievadi korektu e-pasta adresi rēķinam un apstiprinājumam.');
      return;
    }
    if (customerPhone.replace(/\D/g, '').length < 7) {
      setStepError('Lūdzu, ievadi tālruņa numuru saziņai par piegādi.');
      return;
    }
    if (!termsAccepted) {
      setStepError('Lai turpinātu, apstiprini iepazīšanos ar lietošanas noteikumiem un privātuma politiku.');
      return;
    }
    setUnlockedStep((prev) => (prev < 2 ? 2 : prev));
    setActiveStep(2);
  };

  const handleStep2Continue = () => {
    setStepError(null);
    if (addressMode === 'address') {
      if (!streetAddress.trim() || !city.trim()) {
        setStepError('Lūdzu, norādi piegādes ielu/māju un pilsētu vai pagastu, vai izvēlies saņemšanu veikalā.');
        return;
      }
      if (deliveryOptionId === 'store_pickup') {
        const c = city.trim().toLowerCase();
        if (c.includes('usm')) {
          setDeliveryOptionId('van_usma');
        } else if (c.includes('stend')) {
          setDeliveryOptionId('van_stende');
        } else if (c.includes('tals') || c.includes('pastend') || c.includes('sabil')) {
          setDeliveryOptionId('van_talsi');
        } else {
          setDeliveryOptionId('van_ventspils');
        }
      }
    } else {
      if (deliveryOptionId !== 'service_included') {
        setDeliveryOptionId('store_pickup');
      }
    }
    setUnlockedStep((prev) => (prev < 3 ? 3 : prev));
    setActiveStep(3);
  };

  const handleStep3Continue = () => {
    setStepError(null);
    if (
      ((!ENABLE_INCREDIT_LEASING || isRentalCheckout) && paymentMethod === 'incredit') ||
      (!ENABLE_CARD_PAYMENTS && paymentMethod === 'card')
    ) {
      setPaymentMethod('banklink');
    }
    setUnlockedStep(4);
    setActiveStep(4);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setStepError(null);

    const activeMethod: PaymentMethodType =
      (!ENABLE_INCREDIT_LEASING && paymentMethod === 'incredit') ||
      (!ENABLE_CARD_PAYMENTS && paymentMethod === 'card')
        ? 'banklink'
        : paymentMethod;

    if (activeMethod === 'incredit' && !increditConsentAccepted) {
      setStepError(
        'Lai iesniegtu nomaksas pieteikumu, lūdzu, atzīmējiet piekrišanu personas datu nodošanai SIA "InCREDIT GROUP".'
      );
      return;
    }

    setIsProcessing(true);

    const orderNum = `VV-ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim() || 'Klients';

    const resolvedMethod =
      activeMethod === 'incredit'
        ? `Incredit nomaksa (${leaseTermMonths} mēn. · Finansējamā summa ${formatPrice(financedAmountEur)}${
            clampedFirstPayment > 0 ? ` · Pirmā iemaksa ${formatPrice(clampedFirstPayment)}` : ''
          })`
        : activeMethod === 'card'
          ? 'Bankas karte (Visa / Mastercard · MakeCommerce)'
          : `${selectedBank.toUpperCase()} internetbanka (MakeCommerce)`;

    const guaranteeDuration =
      checkoutPayload.type === 'rental'
        ? 0
        : checkoutPayload.type === 'single_bike' && checkoutPayload.data?.assemblyOption === 'box'
          ? 0
          : 24;

    const fullAddress =
      addressMode === 'store' || selectedDeliveryConfig.methodType === 'store_pickup'
        ? 'Saņemšana veikalā Rindas iela 44, Ventspils'
        : [streetAddress.trim(), city.trim(), postalCode.trim()].filter(Boolean).join(', ');

    const newOrder: OrderRecord = {
      id: `ord_${Date.now()}`,
      orderNumber: orderNum,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      items: summaryItems.map((it) => ({
        id: it.id,
        type: it.type,
        productId: it.productId,
        name: it.name,
        priceEur: it.priceEur,
        quantity: it.quantity,
        image: it.image,
        details: it.details,
      })),
      subtotalEur: afterDiscountEur,
      shippingEur,
      totalEur: grandTotalEur,
      currency,
      customer: {
        name: customerType === 'company' && companyName ? `${fullName} (${companyName})` : fullName,
        email: customerEmail.trim(),
        phone: customerPhone.trim(),
        address: fullAddress,
        city: addressMode === 'store' ? 'Ventspils' : city.trim() || 'Ventspils / Talsu rajons',
      },
      deliveryMethod: selectedDeliveryConfig.methodType,
      paymentStatus: 'pending',
      paymentMethod: resolvedMethod,
      trackingCode: `TRK-${Math.floor(100000 + Math.random() * 900000)}`,
      guaranteeCertificates: [
        {
          itemName: checkoutPayload.title,
          durationMonths: guaranteeDuration,
          code:
            checkoutPayload.type === 'rental'
              ? `NOMA-${Math.floor(1000 + Math.random() * 9000)}`
              : guaranteeDuration > 0
                ? `CERT-${Math.floor(1000 + Math.random() * 9000)}`
                : 'BEZ-GARANTIJAS-KASTE',
        },
      ],
    };

    const invoicePayload: InvoiceDispatchPayload = {
      orderNumber: orderNum,
      createdAt: newOrder.createdAt,
      customerName: newOrder.customer.name,
      customerEmail: customerEmail.trim(),
      customerPhone: customerPhone.trim(),
      address: fullAddress,
      deliveryLabel: selectedDeliveryConfig.title,
      paymentMethodLabel: resolvedMethod,
      items: summaryItems.map((it) => ({
        name: it.name,
        details: it.details,
        quantity: it.quantity,
        unitPriceFormatted: formatPrice(it.priceEur),
        lineTotalFormatted: formatPrice(it.priceEur * it.quantity),
      })),
      subtotalFormatted: formatPrice(subtotalEur),
      discountFormatted: discountEur > 0 ? formatPrice(discountEur) : undefined,
      shippingFormatted: shippingEur === 0 ? 'Bezmaksas (€0)' : formatPrice(shippingEur),
      totalFormatted: formatPrice(grandTotalEur),
      notes: [
        checkoutPayload.type === 'service' && checkoutPayload.data?.trackingCode
          ? `Servisa kods: ${checkoutPayload.data.trackingCode}`
          : '',
        checkoutPayload.type === 'service' && checkoutPayload.data?.bikeModel
          ? `Velosipēds: ${checkoutPayload.data.bikeModel}`
          : '',
        checkoutPayload.type === 'service' && checkoutPayload.data?.bikeSerial
          ? `Rāmja Nr.: ${checkoutPayload.data.bikeSerial}`
          : '',
        checkoutPayload.type === 'service' && checkoutPayload.data?.pickupLocation?.preferredDate
          ? `Savākšana: ${checkoutPayload.data.pickupLocation.preferredDate} ${checkoutPayload.data.pickupLocation.preferredTimeSlot || ''}`.trim()
          : '',
        deliveryNotes.trim() ? `Piegādes piezīme: ${deliveryNotes.trim()}` : '',
        companyRegNo.trim() ? `Uzņēmuma Reģ./PVN Nr.: ${companyRegNo.trim()}` : '',
      ]
        .filter(Boolean)
        .join(' | '),
      kind: checkoutPayload.type === 'service' ? 'service' : 'order',
    };

    try {
      if ((activeMethod === 'card' || activeMethod === 'banklink') && makeCommerceReady) {
        const tx = await createMakeCommerceTransaction({
          amountEur: grandTotalEur,
          currency: 'EUR',
          reference: orderNum,
          email: customerEmail.trim(),
          merchantData: orderNum,
        });

        savePendingMakeCommerceOrder({
          order: newOrder,
          invoicePayload,
          clearCartOnSuccess: checkoutPayload.type === 'cart',
          transactionId: tx.id,
        });

        if (activeMethod === 'banklink') {
          const bankUrl = findBanklinkUrl(tx.paymentMethods, selectedBank);
          if (!bankUrl) {
            throw new Error(`Izvēlētā banka (${selectedBank.toUpperCase()}) šobrīd nav pieejama MakeCommerce sarakstā.`);
          }
          window.location.assign(bankUrl);
          return;
        }

        if (!hasMakeCommerceCardsEnabled(tx.paymentMethods)) {
          throw new Error(
            'MakeCommerce šim veikalam vēl nav aktivizējis Visa/Mastercard karšu apmaksu — lūdzu, izvēlieties Internetbanku (BankLink) vai sazinieties ar MakeCommerce atbalstu, lai pieslēgtu karšu maksājumus domēnam ventvelo.lv.'
          );
        }

        let cardAuth: { token?: string; transactionId: string; status?: string };
        try {
          cardAuth = await openMakeCommerceCardCheckout({
            transactionId: tx.id,
            amountEur: grandTotalEur,
            currency: 'EUR',
            email: customerEmail.trim(),
          });
        } catch (iframeErr) {
          const fallbackUrl = findMakeCommerceCardFallbackUrl(tx.paymentMethods);
          if (fallbackUrl && iframeErr instanceof Error && !iframeErr.message.includes('atcelts')) {
            window.location.assign(fallbackUrl);
            return;
          }
          throw iframeErr;
        }

        if (cardAuth.token || cardAuth.status?.toUpperCase() !== 'COMPLETED') {
          await completeMakeCommerceCardPayment({
            transactionId: cardAuth.transactionId,
            token: cardAuth.token,
            amountEur: grandTotalEur,
            currency: 'EUR',
          });
        }

        newOrder.paymentStatus = 'paid';
      } else {
        await new Promise((r) => setTimeout(r, 450));
      }

      setIsProcessing(false);
      addOrder(newOrder);
      setConfirmedOrder(newOrder);
      setIsSuccess(true);
      window.history.pushState({}, '', `/paldies/?ref=${encodeURIComponent(orderNum)}`);
      setLastInvoicePayload(invoicePayload);
      setEmailDispatchState('sending');
      setEmailProviderDown(false);

      void sendInvoiceEmails(invoicePayload).then((res) => {
        if (res.ok) {
          setEmailDispatchState('sent');
          showToast(
            res.customerIncluded
              ? `Rēķins #${orderNum} nosūtīts uz ${customerEmail.trim()} un ${STORE_OFFICIAL_EMAIL}!`
              : `Rēķins #${orderNum} nosūtīts uz ${STORE_OFFICIAL_EMAIL}!`
          );
        } else if (res.needsActivation) {
          setEmailDispatchState('needs_activation');
          showToast(`Nepieciešama vienreizēja e-pasta aktivizācija adresē ${STORE_OFFICIAL_EMAIL}!`);
        } else {
          setEmailDispatchState('error');
          setEmailProviderDown(Boolean(res.providerUnavailable));
        }
      });

      if (checkoutPayload.type === 'cart') {
        clearCart();
      }
    } catch (err: unknown) {
      setIsProcessing(false);
      setStepError(
        err instanceof Error
          ? err.message
          : 'Maksājuma apstrāde neizdevās. Lūdzu, mēģiniet vēlreiz vai izvēlieties citu maksājuma veidu.'
      );
    }
  };

  const handleClose = () => {
    setIsCheckoutModalOpen(false);
    setIsSuccess(false);
    if (window.location.pathname.startsWith('/paldies')) {
      window.history.replaceState({}, '', '/');
    }
  };

  const bankLabels: Record<typeof selectedBank, string> = {
    swedbank: 'Swedbank',
    seb: 'SEB banka',
    citadele: 'Citadele',
    luminor: 'Luminor',
    revolut: 'Revolut',
    other: 'Cita banka (MakeCommerce)',
  };

  const getSubmitButtonLabel = () => {
    if (isProcessing) return 'Sagatavo pasūtījumu...';
    if (ENABLE_INCREDIT_LEASING && paymentMethod === 'incredit') {
      return 'Iesniegt nomaksas pieteikumu';
    }
    if (paymentMethod === 'card') {
      return `Droši apmaksāt ar karti (${formatPrice(grandTotalEur)})`;
    }
    return `Turpināt uz ${bankLabels[selectedBank]} (${formatPrice(grandTotalEur)})`;
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/75 backdrop-blur-xs flex items-start sm:items-center justify-center p-2 sm:p-5">
      <div className="bg-stone-50 border border-stone-200 rounded-2xl max-w-5xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[95vh]">
        {/* Top Bar */}
        <div className="bg-stone-900 text-white px-5 sm:px-7 py-4 flex items-center justify-between border-b border-stone-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
              <Lock className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h2 className="font-bold text-base sm:text-lg text-white font-heading leading-tight">
                Pasūtījuma noformēšana
              </h2>
              <p className="text-[11px] text-stone-400">
                VentVelo kase · Rindas iela 44, Ventspils · Droša šifrēta datu apstrāde
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 text-stone-400 hover:text-white rounded-lg hover:bg-stone-800 transition-colors cursor-pointer"
            aria-label="Aizvērt kases logu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 p-4 sm:p-6">
          {isSuccess && confirmedOrder ? (
            /* Confirmation View */
            <div className="max-w-xl mx-auto bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 text-center space-y-5 shadow-xs my-4">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                <Check className="w-8 h-8" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-2xl font-bold text-stone-950 font-heading">
                  {ENABLE_INCREDIT_LEASING && paymentMethod === 'incredit'
                    ? 'Pasūtījums reģistrēts Incredit nomaksai!'
                    : confirmedOrder.paymentStatus === 'paid'
                      ? 'Maksājums apstiprināts un pasūtījums pieņemts!'
                      : 'Pasūtījums reģistrēts!'}
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                  Paldies, <strong className="text-stone-900">{confirmedOrder.customer.name}</strong>! Jūsu pasūtījuma
                  numurs ir <strong className="font-mono text-stone-950">#{confirmedOrder.orderNumber}</strong>.
                </p>
              </div>

              {ENABLE_INCREDIT_LEASING && paymentMethod === 'incredit' && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-left text-xs text-stone-800 space-y-1">
                  <div className="font-bold text-stone-950">
                    Nākamais solis (Incredit nomaksa):
                  </div>
                  <p className="leading-relaxed">
                    Incredit nomaksas pieteikuma saite ar Smart-ID / eParaksts parakstīšanu ir nosūtīta uz{' '}
                    <strong>{confirmedOrder.customer.email}</strong>. Pēc līguma apstiprināšanas meistars Raivis sagatavos
                    velosipēdu saņemšanai vai piegādei.
                  </p>
                </div>
              )}

              {/* Automatic Invoice Dispatch Status */}
              <div
                className={`rounded-xl p-3.5 text-left text-xs border flex items-start gap-2.5 ${
                  emailDispatchState === 'sent'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : emailDispatchState === 'needs_activation' || emailDispatchState === 'error'
                      ? 'bg-amber-50 border-amber-200 text-stone-800'
                      : 'bg-stone-50 border-stone-200 text-stone-700'
                }`}
              >
                <Mail className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                <div className="space-y-2 leading-relaxed">
                  {emailDispatchState === 'sending' && (
                    <p className="font-medium">
                      Sūta elektronisko rēķinu uz <strong>{confirmedOrder.customer.email}</strong> un{' '}
                      <strong>{STORE_OFFICIAL_EMAIL}</strong>...
                    </p>
                  )}
                  {emailDispatchState === 'sent' && (
                    <p>
                      <strong className="font-semibold">Rēķins nosūtīts automātiski!</strong> Rēķina kopija nosūtīta uz{' '}
                      <strong>{confirmedOrder.customer.email}</strong> un veikala oficiālo e-pastu{' '}
                      <strong>{STORE_OFFICIAL_EMAIL}</strong>.
                    </p>
                  )}
                  {emailDispatchState === 'needs_activation' && (
                    <>
                      <p>
                        <strong className="font-semibold">Nepieciešama vienreizēja e-pasta aktivizācija!</strong> Uz{' '}
                        <strong>{STORE_OFFICIAL_EMAIL}</strong> ir izsūtīta FormSubmit apstiprinājuma vēstule ar pogu{' '}
                        <em>Activate Form</em> (pārbaudi arī Gmail <strong>Spam / Mēstules</strong> un{' '}
                        <strong>Atjauninājumi / Reklāmas</strong>). Kad tā tiks apstiprināta, visi rēķini tiks sūtīti
                        pilnībā automātiski.
                      </p>
                      {lastInvoicePayload && (
                        <button
                          type="button"
                          onClick={() => submitViaStandardForm(lastInvoicePayload)}
                          className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold rounded-lg text-[11px] cursor-pointer"
                        >
                          Pieprasīt aktivizāciju / nosūtīt caur FormSubmit lapu
                        </button>
                      )}
                    </>
                  )}
                  {emailDispatchState === 'error' && (
                    <>
                      <p>
                        {emailProviderDown
                          ? `Pasūtījums apstiprināts! E-pasta sūtīšanas starpnieks (FormSubmit) šobrīd īslaicīgi neatbild — nosūti rēķinu uz ${STORE_OFFICIAL_EMAIL} ar savu e-pasta lietotni vai lejupielādē PDF zemāk.`
                          : 'Pasūtījums apstiprināts! Neizdevās nosūtīt rēķinu fonā — nosūti to ar savu e-pasta lietotni vai lejupielādē PDF zemāk.'}
                      </p>
                      {lastInvoicePayload && (
                        <div className="flex flex-wrap gap-2">
                          <a
                            href={buildMailtoHref(lastInvoicePayload)}
                            className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white font-semibold rounded-lg text-[11px] inline-flex items-center gap-1"
                          >
                            <Mail className="w-3 h-3" />
                            <span>Nosūtīt no savas e-pasta lietotnes</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => submitViaStandardForm(lastInvoicePayload)}
                            className="px-3 py-1.5 bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 font-medium rounded-lg text-[11px] cursor-pointer"
                          >
                            FormSubmit lapa
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 text-xs space-y-2 text-left">
                <div className="flex justify-between gap-4">
                  <span className="text-stone-500">Summa (ar PVN):</span>
                  <span className="font-mono font-bold text-stone-950 tabular-nums">
                    {formatPrice(confirmedOrder.totalEur)}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-stone-500">Apmaksas veids:</span>
                  <span className="font-semibold text-stone-900 text-right">{confirmedOrder.paymentMethod}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-stone-500">Piegādes veids:</span>
                  <span className="font-semibold text-stone-900 text-right">{selectedDeliveryConfig.title}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-stone-500">Adrese / Saņemšana:</span>
                  <span className="font-medium text-stone-800 text-right">{confirmedOrder.customer.address}</span>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap justify-center gap-3">
                {lastInvoicePayload && (
                  <button
                    type="button"
                    onClick={() => void downloadInvoicePdf(lastInvoicePayload)}
                    className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-900 border border-stone-300 rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Lejupielādēt rēķinu (.pdf)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs"
                >
                  Aizvērt
                </button>
                <a
                  href="https://wa.me/37127583888"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-xs inline-flex items-center gap-1.5"
                >
                  <span>Sazināties WhatsApp ar meistaru</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ) : (
            /* 2-Column Veloprofs-Style Checkout Layout */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* RIGHT COLUMN: Order Summary & Promo Code */}
              <aside className="lg:col-span-4 lg:order-2 lg:sticky lg:top-0 space-y-4">
                <div className="bg-white border border-stone-200 rounded-xl shadow-xs overflow-hidden">
                  {/* Items Count & Toggle */}
                  <div className="px-5 py-3.5 border-b border-stone-200 flex items-center justify-between bg-stone-50/70">
                    <span className="text-xs font-bold text-stone-900">
                      {summaryItems.reduce((sum, i) => sum + i.quantity, 0)}{' '}
                      {summaryItems.reduce((sum, i) => sum + i.quantity, 0) === 1 ? 'vienība' : 'vienības'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowOrderItems((prev) => !prev)}
                      className="text-xs font-medium text-stone-600 hover:text-stone-950 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{showOrderItems ? 'paslēpt sīkāk' : 'parādīt sīkāk'}</span>
                      {showOrderItems ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Expandable Items List */}
                  {showOrderItems && (
                    <div className="px-5 py-3 divide-y divide-stone-100 max-h-60 overflow-y-auto">
                      {summaryItems.map((item) => (
                        <div key={item.id} className="py-2.5 flex items-start gap-3">
                          {item.image && (
                            <BikeImage
                              src={item.image}
                              alt={item.name}
                              className="w-12 h-12 rounded-lg object-contain bg-white border border-stone-200 p-0.5 shrink-0"
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-semibold text-stone-900 leading-snug line-clamp-2">
                              {item.quantity > 1 ? `${item.quantity} × ` : ''}
                              {item.name}
                            </div>
                            {item.details && (
                              <div className="text-[11px] text-stone-500 mt-0.5 leading-snug">{item.details}</div>
                            )}
                          </div>
                          <div className="text-xs font-mono font-bold text-stone-950 tabular-nums shrink-0">
                            {formatPrice(item.priceEur * item.quantity)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Pricing Breakdown */}
                  <div className="px-5 py-4 border-t border-stone-200 space-y-2 text-xs">
                    <div className="flex justify-between text-stone-600">
                      <span>Starpsumma</span>
                      <span className="font-mono font-semibold text-stone-900 tabular-nums">
                        {formatPrice(subtotalEur)}
                      </span>
                    </div>

                    {discountEur > 0 && (
                      <div className="flex justify-between text-emerald-700 font-medium">
                        <span>Atlaide ({appliedPromo})</span>
                        <span className="font-mono font-bold tabular-nums">-{formatPrice(discountEur)}</span>
                      </div>
                    )}

                    <div className="flex justify-between text-stone-600">
                      <span>Piegādes izmaksas</span>
                      {unlockedStep >= 3 || activeStep >= 3 ? (
                        <span className="font-mono font-semibold text-stone-900 tabular-nums">
                          {shippingEur === 0 ? 'Bezmaksas (€0)' : formatPrice(shippingEur)}
                        </span>
                      ) : (
                        <span className="text-stone-500">Izvēlies 3. solī</span>
                      )}
                    </div>

                    <div className="pt-3 border-t border-stone-200 flex items-baseline justify-between">
                      <span className="text-sm font-bold text-stone-950 font-heading">Kopā (ar PVN)</span>
                      <span className="text-xl font-bold font-mono text-stone-950 tabular-nums">
                        {formatPrice(grandTotalEur)}
                      </span>
                    </div>

                    {ENABLE_INCREDIT_LEASING && activeStep === 4 && !isRentalCheckout && paymentMethod === 'incredit' && (
                      <div className="mt-2 pt-2.5 border-t border-dashed border-stone-200 space-y-1 text-[11px]">
                        {clampedFirstPayment > 0 && (
                          <div className="flex justify-between text-stone-600">
                            <span>Pirmā iemaksa:</span>
                            <span className="font-mono font-semibold text-stone-900 tabular-nums">
                              {formatPrice(clampedFirstPayment)}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between text-emerald-800 font-semibold">
                          <span>Incredit ({leaseTermMonths} mēn.):</span>
                          <span className="font-mono font-bold tabular-nums">
                            {formatPrice(financedAmountEur)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Promo Code Row */}
                  <div className="px-5 py-3.5 bg-stone-50 border-t border-stone-200 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Tag className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value)}
                          placeholder="Atlaides vai kupona kods"
                          className="w-full pl-8 pr-2.5 py-2 bg-white border border-stone-300 rounded-lg text-xs focus:outline-none focus:border-stone-900"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        className="px-3.5 py-2 bg-stone-200 hover:bg-stone-300 text-stone-900 text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        Pievienot
                      </button>
                    </div>
                    {promoMessage && (
                      <p className={`text-[11px] ${appliedPromo ? 'text-emerald-700 font-medium' : 'text-stone-600'}`}>
                        {promoMessage}
                      </p>
                    )}
                  </div>
                </div>

                {/* Compact Trust & Security Block */}
                <div className="bg-white border border-stone-200 rounded-xl px-4 py-3 text-[11px] text-stone-600 space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-700 font-semibold">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>256-bitu SSL šifrēts savienojums</span>
                  </div>
                  <p className="leading-relaxed">
                    {isRentalCheckout
                      ? 'Jautājumi par nomu vai piegādi? '
                      : 'Jautājumi par apmaksu vai piegādi? '}
                    <a
                      href="https://wa.me/37127583888"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-stone-900 font-semibold underline"
                    >
                      Raksti WhatsApp meistaram
                    </a>{' '}
                    vai skati{' '}
                    <button
                      type="button"
                      onClick={() => openSecurityModal('all')}
                      className="text-stone-900 font-semibold underline cursor-pointer"
                    >
                      Noteikumus
                    </button>{' '}
                    un{' '}
                    <button
                      type="button"
                      onClick={() => openSecurityModal('privacy')}
                      className="text-stone-900 font-semibold underline cursor-pointer"
                    >
                      Privātuma politiku
                    </button>
                    .
                  </p>
                </div>
              </aside>

              {/* LEFT COLUMN: 4-Step Veloprofs Accordion Flow */}
              <div className="lg:col-span-8 lg:order-1 space-y-3">
                {stepError && (
                  <div className="bg-red-50 border border-red-200 text-red-800 text-xs font-medium px-4 py-3 rounded-xl">
                    {stepError}
                  </div>
                )}

                {/* STEP 1: Personīgā informācija */}
                <section className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-xs">
                  <div
                    onClick={() => {
                      if (activeStep !== 1) {
                        setStepError(null);
                        setActiveStep(1);
                      }
                    }}
                    className={`px-5 py-4 flex items-center justify-between gap-3 ${
                      activeStep !== 1 ? 'cursor-pointer hover:bg-stone-50/70' : 'border-b border-stone-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                          activeStep > 1
                            ? 'bg-emerald-600 text-white'
                            : activeStep === 1
                              ? 'bg-stone-900 text-white'
                              : 'bg-stone-100 text-stone-500'
                        }`}
                      >
                        {activeStep > 1 ? <Check className="w-3.5 h-3.5" /> : '1'}
                      </span>
                      <div>
                        <h3 className="font-bold text-sm sm:text-base text-stone-950 font-heading">
                          Personīgā informācija
                        </h3>
                        {activeStep !== 1 && firstName && (
                          <p className="text-xs text-stone-500 mt-0.5">
                            {firstName} {lastName} · {customerEmail} · {customerPhone}
                          </p>
                        )}
                      </div>
                    </div>
                    {activeStep !== 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setStepError(null);
                          setActiveStep(1);
                        }}
                        className="text-xs font-semibold text-stone-700 hover:text-stone-950 inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Labot</span>
                      </button>
                    )}
                  </div>

                  {activeStep === 1 && (
                    <div className="p-5 sm:p-6 space-y-4 text-xs">
                      {/* Customer Type */}
                      <div className="flex flex-wrap items-center gap-5 pb-1">
                        <span className="font-semibold text-stone-700 min-w-[110px]">Statuss</span>
                        <label className="inline-flex items-center gap-2 cursor-pointer text-stone-900 font-medium">
                          <input
                            type="radio"
                            name="customerType"
                            checked={customerType === 'private'}
                            onChange={() => setCustomerType('private')}
                            className="accent-stone-900"
                          />
                          <span>Privātpersona</span>
                        </label>
                        <label className="inline-flex items-center gap-2 cursor-pointer text-stone-900 font-medium">
                          <input
                            type="radio"
                            name="customerType"
                            checked={customerType === 'company'}
                            onChange={() => setCustomerType('company')}
                            className="accent-stone-900"
                          />
                          <span>Uzņēmums (Juridiska persona)</span>
                        </label>
                      </div>

                      {customerType === 'company' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-stone-50 p-3.5 rounded-xl border border-stone-200">
                          <div>
                            <label className="block text-stone-700 font-medium mb-1">Uzņēmuma nosaukums *</label>
                            <input
                              type="text"
                              value={companyName}
                              onChange={(e) => setCompanyName(e.target.value)}
                              placeholder="SIA Nosaukums"
                              className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-stone-700 font-medium mb-1">Reģ. Nr. / PVN Nr.</label>
                            <input
                              type="text"
                              value={companyRegNo}
                              onChange={(e) => setCompanyRegNo(e.target.value)}
                              placeholder="LV4000..."
                              className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs"
                            />
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-stone-700 font-medium mb-1">Vārds *</label>
                          <input
                            type="text"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            placeholder="Ievadi vārdu"
                            className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-xs focus:outline-none focus:border-stone-900"
                          />
                        </div>
                        <div>
                          <label className="block text-stone-700 font-medium mb-1">Uzvārds *</label>
                          <input
                            type="text"
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            placeholder="Ievadi uzvārdu"
                            className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-xs focus:outline-none focus:border-stone-900"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-stone-700 font-medium mb-1">E-pasts *</label>
                          <input
                            type="email"
                            value={customerEmail}
                            onChange={(e) => setCustomerEmail(e.target.value)}
                            placeholder="vards@epasts.lv"
                            className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-xs focus:outline-none focus:border-stone-900"
                          />
                          <p className="text-[11px] text-stone-500 mt-1">
                            {ENABLE_INCREDIT_LEASING
                              ? 'Rēķinam, līzinga saitei un garantijas sertifikātam'
                              : 'Rēķinam un garantijas sertifikātam'}
                          </p>
                        </div>
                        <div>
                          <label className="block text-stone-700 font-medium mb-1">Tālrunis *</label>
                          <input
                            type="tel"
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                            placeholder="+371 20000000"
                            className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-xs focus:outline-none focus:border-stone-900"
                          />
                          <p className="text-[11px] text-stone-500 mt-1">
                            Meistara vai busiņa šofera saziņai pirms piegādes
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2.5 pt-2 border-t border-stone-100">
                        <label className="flex items-start gap-2.5 cursor-pointer text-stone-700">
                          <input
                            type="checkbox"
                            checked={newsletterOptIn}
                            onChange={(e) => setNewsletterOptIn(e.target.checked)}
                            className="mt-0.5 accent-stone-900"
                          />
                          <span>Vēlos saņemt sezonas velo apkopes atgādinājumus un jaunumus</span>
                        </label>

                        <label className="flex items-start gap-2.5 cursor-pointer text-stone-900 font-medium">
                          <input
                            type="checkbox"
                            checked={termsAccepted}
                            onChange={(e) => setTermsAccepted(e.target.checked)}
                            className="mt-0.5 accent-stone-900"
                          />
                          <span>
                            Es piekrītu{' '}
                            <button
                              type="button"
                              onClick={() => openSecurityModal('payments')}
                              className="underline hover:text-amber-700 cursor-pointer"
                            >
                              veikala lietošanas noteikumiem
                            </button>{' '}
                            un{' '}
                            <button
                              type="button"
                              onClick={() => openSecurityModal('privacy')}
                              className="underline hover:text-amber-700 cursor-pointer"
                            >
                              privātuma politikai
                            </button>{' '}
                            *
                          </span>
                        </label>
                      </div>

                      <button
                        type="button"
                        onClick={handleStep1Continue}
                        className="w-full py-3 px-4 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer font-heading"
                      >
                        Turpināt
                      </button>
                    </div>
                  )}
                </section>

                {/* STEP 2: Adreses */}
                <section className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-xs">
                  <div
                    onClick={() => {
                      if (unlockedStep >= 2 && activeStep !== 2) {
                        setStepError(null);
                        setActiveStep(2);
                      }
                    }}
                    className={`px-5 py-4 flex items-center justify-between gap-3 ${
                      unlockedStep >= 2 && activeStep !== 2
                        ? 'cursor-pointer hover:bg-stone-50/70'
                        : activeStep === 2
                          ? 'border-b border-stone-200'
                          : 'opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                          unlockedStep > 2 && activeStep !== 2
                            ? 'bg-emerald-600 text-white'
                            : activeStep === 2
                              ? 'bg-stone-900 text-white'
                              : 'bg-stone-100 text-stone-500'
                        }`}
                      >
                        {unlockedStep > 2 && activeStep !== 2 ? <Check className="w-3.5 h-3.5" /> : '2'}
                      </span>
                      <div>
                        <h3 className="font-bold text-sm sm:text-base text-stone-950 font-heading">
                          Piegādes adrese
                        </h3>
                        {unlockedStep > 2 && activeStep !== 2 && (
                          <p className="text-xs text-stone-500 mt-0.5">
                            {addressMode === 'store'
                              ? 'Saņemšu klātienē veikalā Rindas ielā 44, Ventspilī'
                              : [streetAddress, city, postalCode].filter(Boolean).join(', ')}
                          </p>
                        )}
                      </div>
                    </div>
                    {unlockedStep >= 2 && activeStep !== 2 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setStepError(null);
                          setActiveStep(2);
                        }}
                        className="text-xs font-semibold text-stone-700 hover:text-stone-950 inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Labot</span>
                      </button>
                    )}
                  </div>

                  {activeStep === 2 && (
                    <div className="p-5 sm:p-6 space-y-4 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setAddressMode('store')}
                          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                            addressMode === 'store'
                              ? 'border-stone-900 bg-stone-50 ring-1 ring-stone-900/20'
                              : 'border-stone-200 hover:bg-stone-50'
                          }`}
                        >
                          <div className="font-bold text-stone-950 flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>Saņemšu veikalā Rindas ielā 44</span>
                          </div>
                          <p className="text-[11px] text-stone-500 mt-1">
                            Nav jāievada mājas adrese — paņem savu velo klātienē Ventspilī
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setAddressMode('address')}
                          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                            addressMode === 'address'
                              ? 'border-stone-900 bg-stone-50 ring-1 ring-stone-900/20'
                              : 'border-stone-200 hover:bg-stone-50'
                          }`}
                        >
                          <div className="font-bold text-stone-950 flex items-center gap-1.5">
                            <Truck className="w-4 h-4 text-stone-700 shrink-0" />
                            <span>Vēlos piegādi uz adresi</span>
                          </div>
                          <p className="text-[11px] text-stone-500 mt-1">
                            VentVelo servisa buss (Ventspils, Usma, Talsi un Stende — bez maksas)
                          </p>
                        </button>
                      </div>

                      {addressMode === 'address' && (
                        <div className="space-y-3.5 pt-1">
                          <div>
                            <label className="block text-stone-700 font-medium mb-1">
                              Iela, mājas un dzīvokļa numurs *
                            </label>
                            <input
                              type="text"
                              value={streetAddress}
                              onChange={(e) => setStreetAddress(e.target.value)}
                              placeholder="piem., Lielais prospekts 10–15"
                              className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-xs focus:outline-none focus:border-stone-900"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                              <label className="block text-stone-700 font-medium mb-1">Pilsēta / Pagasts *</label>
                              <input
                                type="text"
                                value={city}
                                onChange={(e) => setCity(e.target.value)}
                                placeholder="piem., Ventspils, Usma, Talsi, Stende"
                                className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-xs focus:outline-none focus:border-stone-900"
                              />
                            </div>
                            <div>
                              <label className="block text-stone-700 font-medium mb-1">Pasta indekss</label>
                              <input
                                type="text"
                                value={postalCode}
                                onChange={(e) => setPostalCode(e.target.value)}
                                placeholder="LV-3601"
                                className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-xs focus:outline-none focus:border-stone-900"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-stone-700 font-medium mb-1">
                              Piezīmes servisa busa šoferim (neobligāti)
                            </label>
                            <input
                              type="text"
                              value={deliveryNotes}
                              onChange={(e) => setDeliveryNotes(e.target.value)}
                              placeholder="Vārtu kods, vēlamais piegādes laiks u.c."
                              className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-xs focus:outline-none focus:border-stone-900"
                            />
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleStep2Continue}
                        className="w-full py-3 px-4 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer font-heading"
                      >
                        Turpināt
                      </button>
                    </div>
                  )}
                </section>

                {/* STEP 3: Piegādes veids */}
                <section className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-xs">
                  <div
                    onClick={() => {
                      if (unlockedStep >= 3 && activeStep !== 3) {
                        setStepError(null);
                        setActiveStep(3);
                      }
                    }}
                    className={`px-5 py-4 flex items-center justify-between gap-3 ${
                      unlockedStep >= 3 && activeStep !== 3
                        ? 'cursor-pointer hover:bg-stone-50/70'
                        : activeStep === 3
                          ? 'border-b border-stone-200'
                          : 'opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                          unlockedStep > 3 && activeStep !== 3
                            ? 'bg-emerald-600 text-white'
                            : activeStep === 3
                              ? 'bg-stone-900 text-white'
                              : 'bg-stone-100 text-stone-500'
                        }`}
                      >
                        {unlockedStep > 3 && activeStep !== 3 ? <Check className="w-3.5 h-3.5" /> : '3'}
                      </span>
                      <div>
                        <h3 className="font-bold text-sm sm:text-base text-stone-950 font-heading">
                          Piegādes veids
                        </h3>
                        {unlockedStep > 3 && activeStep !== 3 && (
                          <p className="text-xs text-stone-500 mt-0.5">
                            {selectedDeliveryConfig.title} ·{' '}
                            <strong className="text-stone-800">
                              {shippingEur === 0 ? 'Bezmaksas (€0)' : formatPrice(shippingEur)}
                            </strong>
                          </p>
                        )}
                      </div>
                    </div>
                    {unlockedStep >= 3 && activeStep !== 3 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setStepError(null);
                          setActiveStep(3);
                        }}
                        className="text-xs font-semibold text-stone-700 hover:text-stone-950 inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Labot</span>
                      </button>
                    )}
                  </div>

                  {activeStep === 3 && (
                    <div className="p-5 sm:p-6 space-y-3 text-xs">
                      {checkoutPayload.type === 'service' ? (
                        <div className="p-4 rounded-xl border border-stone-900 bg-stone-50 flex items-center justify-between gap-3">
                          <div>
                            <div className="font-bold text-stone-950">{selectedDeliveryConfig.title}</div>
                            <div className="text-[11px] text-stone-500 mt-0.5">{selectedDeliveryConfig.subtitle}</div>
                          </div>
                          <span className="font-mono font-bold text-emerald-700 shrink-0">€0</span>
                        </div>
                      ) : (
                        DELIVERY_OPTIONS.map((opt) => {
                          const cost = getShippingCost(opt.id);
                          const isSelected = deliveryOptionId === opt.id;
                          return (
                            <label
                              key={opt.id}
                              onClick={() => setDeliveryOptionId(opt.id)}
                              className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                                isSelected
                                  ? 'border-stone-900 bg-stone-50 ring-1 ring-stone-900/20'
                                  : 'border-stone-200 hover:bg-stone-50/60'
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <input
                                  type="radio"
                                  name="deliveryOption"
                                  checked={isSelected}
                                  onChange={() => setDeliveryOptionId(opt.id)}
                                  className="mt-0.5 accent-stone-900"
                                />
                                <div>
                                  <div className="font-bold text-stone-950">{opt.title}</div>
                                  <div className="text-[11px] text-stone-500 mt-0.5">{opt.subtitle}</div>
                                  {opt.freeThresholdEur !== null && opt.freeThresholdEur > 0 && cost > 0 && (
                                    <div className="text-[11px] text-amber-700 mt-0.5">
                                      Bezmaksas pasūtījumiem no {formatPrice(opt.freeThresholdEur)}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <span
                                className={`font-mono font-bold shrink-0 tabular-nums ${
                                  cost === 0 ? 'text-emerald-700' : 'text-stone-950'
                                }`}
                              >
                                {cost === 0 ? 'Bezmaksas (€0)' : formatPrice(cost)}
                              </span>
                            </label>
                          );
                        })
                      )}

                      <button
                        type="button"
                        onClick={handleStep3Continue}
                        className="w-full py-3 px-4 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer font-heading mt-2"
                      >
                        Turpināt
                      </button>
                    </div>
                  )}
                </section>

                {/* STEP 4: Maksājums */}
                <section className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-xs">
                  <div
                    onClick={() => {
                      if (unlockedStep >= 4 && activeStep !== 4) {
                        setStepError(null);
                        setActiveStep(4);
                      }
                    }}
                    className={`px-5 py-4 flex items-center justify-between gap-3 ${
                      activeStep === 4 ? 'border-b border-stone-200' : unlockedStep < 4 ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                          activeStep === 4 ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-500'
                        }`}
                      >
                        4
                      </span>
                      <div>
                        <h3 className="font-bold text-sm sm:text-base text-stone-950 font-heading">Maksājums</h3>
                        {activeStep !== 4 && (
                          <p className="text-xs text-stone-500 mt-0.5">
                            {[
                              'Internetbanka (BankLink)',
                              ...(ENABLE_CARD_PAYMENTS ? ['Bankas karte'] : []),
                              ...(ENABLE_INCREDIT_LEASING && !isRentalCheckout ? ['Incredit nomaksa'] : []),
                            ].join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {activeStep === 4 && (
                    <form onSubmit={handleSubmitOrder} className="p-5 sm:p-6 space-y-4 text-xs">
                      <p className="text-stone-600 leading-relaxed">
                        {!ENABLE_CARD_PAYMENTS && (!ENABLE_INCREDIT_LEASING || isRentalCheckout)
                          ? 'Izvēlies savu internetbanku drošai tiešsaistes apmaksai caur MakeCommerce (Smart-ID / kodu kalkulators).'
                          : isRentalCheckout
                            ? 'Izvēlies sev piemērotāko apmaksas veidu velosipēda nomai.'
                            : ENABLE_INCREDIT_LEASING
                              ? 'Izvēlies sev piemērotāko norēķinu veidu — atverot konkrēto sadaļu, redzēsi precīzus nosacījumus un mēneša maksājumu aprēķinu.'
                              : 'Izvēlies sev piemērotāko norēķinu veidu caur MakeCommerce.'}
                      </p>

                      {/* 1. INTERNETBANKA (BANKLINK) */}
                      <div
                        className={`rounded-xl border transition-all overflow-hidden ${
                          paymentMethod === 'banklink'
                            ? 'border-stone-900 ring-1 ring-stone-900/20'
                            : 'border-stone-200'
                        }`}
                      >
                        <label
                          onClick={() => setPaymentMethod('banklink')}
                          className={`p-4 flex items-center justify-between gap-3 cursor-pointer ${
                            paymentMethod === 'banklink' ? 'bg-stone-50' : 'bg-white hover:bg-stone-50'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="radio"
                              name="paymentMethod"
                              checked={paymentMethod === 'banklink'}
                              onChange={() => setPaymentMethod('banklink')}
                              className="accent-stone-900"
                            />
                            <div>
                              <div className="font-bold text-sm text-stone-950 flex items-center gap-1.5">
                                <Building className="w-4 h-4 text-stone-700" />
                                <span>Internetbanka (BankLink)</span>
                              </div>
                              <div className="text-[11px] text-stone-500">
                                Swedbank · SEB · Citadele · Luminor caur MakeCommerce (Smart-ID)
                              </div>
                            </div>
                          </div>
                          <span className="font-mono font-bold text-stone-950 shrink-0 tabular-nums">
                            {formatPrice(grandTotalEur)}
                          </span>
                        </label>

                        {paymentMethod === 'banklink' && (
                          <div className="p-4 bg-stone-50 border-t border-stone-200 space-y-3">
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              {[
                                { id: 'swedbank', name: 'Swedbank' },
                                { id: 'seb', name: 'SEB banka' },
                                { id: 'citadele', name: 'Citadele' },
                                { id: 'luminor', name: 'Luminor' },
                                { id: 'revolut', name: 'Revolut' },
                                { id: 'other', name: 'Wise / Paysera / citas' },
                              ].map((bank) => (
                                <button
                                  key={bank.id}
                                  type="button"
                                  onClick={() => setSelectedBank(bank.id as typeof selectedBank)}
                                  className={`p-2.5 rounded-lg border text-center cursor-pointer transition-colors ${
                                    selectedBank === bank.id
                                      ? 'border-stone-900 bg-white font-bold text-stone-950 shadow-xs'
                                      : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                                  }`}
                                >
                                  {bank.name}
                                </button>
                              ))}
                            </div>
                            <p className="text-[11px] text-stone-500">
                              Maksājums tiek apstiprināts caur Tavas izvēlētās bankas drošo autentifikāciju (Smart-ID /
                              kodu kalkulators).
                            </p>
                          </div>
                        )}
                      </div>

                      {/* 2. BANKAS KARTE */}
                      {ENABLE_CARD_PAYMENTS && (
                        <div
                          className={`rounded-xl border transition-all overflow-hidden ${
                            paymentMethod === 'card' ? 'border-stone-900 ring-1 ring-stone-900/20' : 'border-stone-200'
                          }`}
                        >
                          <label
                            onClick={() => setPaymentMethod('card')}
                            className={`p-4 flex items-center justify-between gap-3 cursor-pointer ${
                              paymentMethod === 'card' ? 'bg-stone-50' : 'bg-white hover:bg-stone-50'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <input
                                type="radio"
                                name="paymentMethod"
                                checked={paymentMethod === 'card'}
                                onChange={() => setPaymentMethod('card')}
                                className="accent-stone-900"
                              />
                              <div>
                                <div className="font-bold text-sm text-stone-950 flex items-center gap-1.5">
                                  <CreditCard className="w-4 h-4 text-stone-700" />
                                  <span>Bankas karte (Visa / Mastercard)</span>
                                </div>
                                <div className="text-[11px] text-stone-500">
                                  Tūlītēja tiešsaistes apmaksa ar debetkarti vai kredītkarti caur MakeCommerce
                                </div>
                              </div>
                            </div>
                            <span className="font-mono font-bold text-stone-950 shrink-0 tabular-nums">
                              {formatPrice(grandTotalEur)}
                            </span>
                          </label>

                          {paymentMethod === 'card' && (
                            <div className="p-4 bg-stone-50 border-t border-stone-200 space-y-2.5">
                              <div className="bg-white border border-stone-200 rounded-lg p-3 space-y-1.5 text-xs text-stone-700">
                                <div className="font-bold text-stone-950 flex items-center gap-1.5">
                                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                                  <span>Droša MakeCommerce (PCI-DSS) kartes apmaksa</span>
                                </div>
                                <p className="text-[11px] text-stone-600 leading-relaxed">
                                  Nospiežot apmaksas pogu, atvērsies drošs MakeCommerce (Maksekeskus AS) šifrēts logs
                                  karšu datu ievadei un 3D Secure apstiprinājumam (Visa / Mastercard). VentVelo neievāc un
                                  neglabā Jūsu kartes numuru vai CVC kodu.
                                </p>
                                {!makeCommerceReady && (
                                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
                                    Tiešsaistes MakeCommerce karšu vārteja tiks pieslēgta tūlīt pēc HTTPS aktivizēšanas —
                                    šobrīd pasūtījums tiks reģistrēts ar rēķina nosūtīšanu uz Jūsu e-pastu.
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* 3. INCREDIT NOMAKSA UN LĪZINGS */}
                      {ENABLE_INCREDIT_LEASING && !isRentalCheckout && (
                      <div
                        className={`rounded-xl border-2 transition-all overflow-hidden shadow-sm ${
                          paymentMethod === 'incredit'
                            ? 'border-emerald-600 ring-2 ring-emerald-500/30 shadow-emerald-900/10'
                            : 'border-emerald-500/80 hover:border-emerald-600 shadow-emerald-900/5'
                        }`}
                      >
                        <label
                          onClick={() => setPaymentMethod('incredit')}
                          className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition-colors ${
                            paymentMethod === 'incredit'
                              ? 'bg-emerald-50'
                              : 'bg-gradient-to-r from-emerald-50 via-teal-50/60 to-white hover:from-emerald-100/80'
                          }`}
                        >
                          <div className="flex items-start sm:items-center gap-3 min-w-0">
                            <input
                              type="radio"
                              name="paymentMethod"
                              checked={paymentMethod === 'incredit'}
                              onChange={() => setPaymentMethod('incredit')}
                              className="mt-1 sm:mt-0 accent-emerald-700 shrink-0"
                            />
                            <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                              <CreditCard className="w-5 h-5" />
                            </div>
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-extrabold text-sm sm:text-base text-stone-950">
                                  Incredit nomaksa un līzings
                                </span>
                                <span className="text-[10px] font-bold uppercase tracking-wide bg-emerald-700 text-white px-2 py-0.5 rounded">
                                  Līdz 60 mēn.
                                </span>
                              </div>
                              <div className="text-[11px] text-stone-700">
                                70–10 000 EUR · Parakstīšana ar Smart-ID QES vai eParaksts mobile
                              </div>
                            </div>
                          </div>
                          <span
                            className={`text-xs font-bold px-3 py-1.5 rounded-lg shrink-0 self-start sm:self-center transition-colors ${
                              paymentMethod === 'incredit'
                                ? 'bg-emerald-700 text-white'
                                : 'bg-white border border-emerald-600 text-emerald-800'
                            }`}
                          >
                            {paymentMethod === 'incredit' ? 'Izvēlēts' : 'Izvēlēties nomaksu'}
                          </span>
                        </label>

                        {paymentMethod !== 'incredit' && (
                          <div className="bg-white border-t border-emerald-200/80 px-4 py-1.5 text-center text-[11px] font-bold text-black">
                            {INCREDIT_MANDATORY_WARNING}
                          </div>
                        )}

                        {paymentMethod === 'incredit' && (
                          <div className="p-4 bg-stone-50 border-t border-stone-200 space-y-4">
                            <div>
                              <label className="block font-semibold text-stone-700 mb-1.5">
                                Izvēlies atmaksas termiņu:
                              </label>
                              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                                {[6, 12, 24, 36, 48, 60].map((months) => (
                                  <button
                                    key={months}
                                    type="button"
                                    onClick={() => setLeaseTermMonths(months)}
                                    className={`py-2 rounded-lg border font-semibold cursor-pointer transition-colors ${
                                      leaseTermMonths === months
                                        ? 'border-stone-900 bg-stone-900 text-white'
                                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                                    }`}
                                  >
                                    {months} mēn.
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                              <div>
                                <label className="block font-semibold text-stone-700 mb-1">
                                  Vēlamā pirmā iemaksa (€)
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  max={Math.max(0, grandTotalEur - 30)}
                                  value={firstPaymentEur}
                                  onChange={(e) => setFirstPaymentEur(Number(e.target.value) || 0)}
                                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs font-mono"
                                />
                              </div>

                              <div className="bg-white border border-stone-200 rounded-lg p-2.5 flex items-center justify-between">
                                <div>
                                  <div className="text-[11px] text-stone-500">
                                    Termiņš: {leaseTermMonths} mēn.
                                  </div>
                                  <div className="font-bold text-stone-950">Finansējamā summa:</div>
                                </div>
                                <span className="text-base font-mono font-bold text-emerald-700 tabular-nums">
                                  {formatPrice(financedAmountEur)}
                                </span>
                              </div>
                            </div>

                            <div className="bg-white border border-stone-200 rounded-lg p-3 text-[11px] text-stone-600 space-y-2">
                              <div className="font-bold text-stone-900">Kā darbojas Incredit nomaksa:</div>
                              <p>
                                1. Pēc pasūtījuma un nomaksas pieteikuma iesniegšanas kreditēšanas lēmumu saņemsi
                                īsziņā vai telefoniski ({INCREDIT_CREDIT_HOURS}). 2. Pozitīva lēmuma gadījumā kredīta
                                līgumu parakstīsi attālināti ar kvalificētu elektronisko parakstu (Smart-ID QES vai
                                eParaksts mobile) vai klātienē Rindas ielā 44.
                              </p>
                              <p className="pt-1.5 border-t border-stone-100 text-[10px] text-stone-600 leading-relaxed">
                                {INCREDIT_REPRESENTATIVE_EXAMPLE}{' '}
                                <strong className="text-stone-950">GPL: 44,82%.</strong>
                              </p>
                              <div className="bg-white border border-stone-300 rounded-lg px-3 py-2 text-center text-xs font-bold text-black">
                                {INCREDIT_MANDATORY_WARNING}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                      )}

                      {ENABLE_INCREDIT_LEASING && !isRentalCheckout && paymentMethod === 'incredit' && (
                        <div className="space-y-3">
                          <label className="flex items-start gap-2.5 p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/70 cursor-pointer text-[11px] text-stone-800 leading-relaxed">
                            <input
                              type="checkbox"
                              checked={increditConsentAccepted}
                              onChange={(e) => {
                                setIncreditConsentAccepted(e.target.checked);
                                if (e.target.checked) setStepError(null);
                              }}
                              required
                              className="mt-0.5 accent-emerald-700 shrink-0"
                            />
                            <span>{INCREDIT_CONSENT_TEXT}</span>
                          </label>

                          {increditConsentAccepted && (
                            <div className="bg-white border border-emerald-200 rounded-xl p-3.5 space-y-2">
                              <div className="text-[11px] font-semibold text-stone-700">
                                Tiešsaistes pieteikums caur Incredit (datoram vai tālrunim):
                              </div>
                              <IncreditWidget
                                itemTitle={summaryItems.map((it) => it.name).join(', ').slice(0, 120)}
                                itemPrice={financedAmountEur}
                                period={leaseTermMonths}
                                clientName={firstName.trim()}
                                clientSurname={lastName.trim()}
                                clientPhone={customerPhone.trim()}
                                clientEmail={customerEmail.trim()}
                                promo={appliedPromo || ''}
                                customValue={checkoutPayload.type}
                              />
                              <a
                                href={buildIncreditPopupUrl({
                                  itemTitle: summaryItems.map((it) => it.name).join(', ').slice(0, 120),
                                  itemPrice: financedAmountEur,
                                  period: leaseTermMonths,
                                  clientName: firstName.trim(),
                                  clientSurname: lastName.trim(),
                                  clientPhone: customerPhone.trim(),
                                  clientEmail: customerEmail.trim(),
                                  promo: appliedPromo || '',
                                  customValue: checkoutPayload.type,
                                })}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-block text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 underline"
                              >
                                Atvērt Incredit pieteikuma formu jaunā cilnē →
                              </a>
                            </div>
                          )}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={
                          isProcessing ||
                          (ENABLE_INCREDIT_LEASING &&
                            !isRentalCheckout &&
                            paymentMethod === 'incredit' &&
                            !increditConsentAccepted)
                        }
                        className="w-full py-3.5 px-4 bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-md font-heading mt-2"
                      >
                        <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>{getSubmitButtonLabel()}</span>
                      </button>
                    </form>
                  )}
                </section>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

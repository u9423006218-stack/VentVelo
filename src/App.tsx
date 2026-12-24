import React, { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { AppProvider, useApp } from './context/AppContext';
import { getSeoForPath } from './config/routes';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { ServiceCatalog } from './components/services/ServiceCatalog';
import { ServiceBookingModal } from './components/services/ServiceBookingModal';
import { BikesShowcase } from './components/shop/BikesShowcase';
import { MobileVanFleet } from './components/van/MobileVanFleet';
import { CartDrawer } from './components/checkout/CartDrawer';
import { PaymentGatewayModal } from './components/checkout/PaymentGatewayModal';
import { SupportChat } from './components/chat/SupportChat';
import { SecurityModal } from './components/security/SecurityModal';
import { consumePendingMakeCommerceOrder } from './utils/makecommerce';
import { sendInvoiceEmails, STORE_OFFICIAL_EMAIL } from './utils/invoiceEmail';
import { CheckCircle } from 'lucide-react';

const MainContent: React.FC = () => {
  const { toastMessage, addOrder, clearCart, showToast } = useApp();
  const location = useLocation();

  useEffect(() => {
    const seo = getSeoForPath(location.pathname);
    document.title = seo.title;

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', seo.description);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', seo.canonical);
  }, [location.pathname]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mcStatus = params.get('mc_status');
    const mcRef = params.get('mc_ref');
    if (!mcStatus) return;

    const pending = consumePendingMakeCommerceOrder();
    if (mcStatus === 'completed' && pending) {
      pending.order.paymentStatus = 'paid';
      addOrder(pending.order);
      if (pending.clearCartOnSuccess) {
        clearCart();
      }
      void sendInvoiceEmails(pending.invoicePayload);
      showToast(
        `Maksājums apstiprināts! Pasūtījums #${pending.order.orderNumber} pieņemts un rēķins nosūtīts uz ${pending.order.customer.email} un ${STORE_OFFICIAL_EMAIL}.`
      );
      window.history.replaceState({}, '', `/paldies/?ref=${encodeURIComponent(pending.order.orderNumber)}`);
      return;
    } else if (mcStatus === 'completed') {
      clearCart();
      showToast(
        `Maksājums apstiprināts!${mcRef ? ` Pasūtījums #${mcRef} pieņemts.` : ''} Rēķins tiks nosūtīts uz Jūsu e-pastu.`
      );
      window.history.replaceState({}, '', mcRef ? `/paldies/?ref=${encodeURIComponent(mcRef)}` : '/paldies/');
      return;
    } else if (mcStatus === 'cancelled') {
      showToast('Maksājums caur MakeCommerce tika atcelts.');
    } else if (mcStatus === 'pending' && pending) {
      addOrder(pending.order);
      showToast(`Pasūtījums #${pending.order.orderNumber} reģistrēts un gaida bankas apstiprinājumu.`);
    } else if (mcStatus === 'pending') {
      showToast(`Pasūtījums${mcRef ? ` #${mcRef}` : ''} reģistrēts un gaida bankas apstiprinājumu.`);
    } else if (mcStatus === 'failed') {
      showToast('MakeCommerce maksājuma pārbaude neizdevās. Lūdzu, mēģiniet vēlreiz.');
    }

    params.delete('mc_status');
    params.delete('mc_ref');
    params.delete('mc_tx');
    const cleanQuery = params.toString();
    const nextUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', nextUrl);
  }, [addOrder, clearCart, showToast]);

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 font-sans text-stone-900 selection:bg-amber-500 selection:text-white overflow-x-clip">
      {/* Toast Notification Banner */}
      {toastMessage && (
        <div className="fixed top-18 right-4 sm:right-6 z-50 animate-in fade-in slide-in-from-top-4 duration-200">
          <div className="bg-stone-900 text-white px-4 py-2.5 rounded-xl shadow-xl border border-stone-700 flex items-center gap-2.5 text-xs">
            <CheckCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-medium">{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Primary Top Bar */}
      <Header />

      {/* Main Routed Content */}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<ServiceCatalog />} />
          <Route path="/serviss" element={<ServiceCatalog />} />
          <Route path="/veikals" element={<BikesShowcase />} />
          <Route path="/izbraukuma-buss" element={<MobileVanFleet />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Interactive Modals and Slide-over Drawers */}
      <ServiceBookingModal />
      <CartDrawer />
      <PaymentGatewayModal />
      <SecurityModal />
      <SupportChat />

      {/* Primary Footer */}
      <Footer />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}

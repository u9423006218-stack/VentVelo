import React from 'react';
import { useApp } from '../../context/AppContext';
import { ENABLE_CARD_PAYMENTS, ENABLE_INCREDIT_LEASING } from '../../config/features';
import { 
  ShieldCheck, 
  MapPin, 
  Phone, 
  Mail, 
  Clock, 
  Truck, 
  CreditCard, 
  Lock,
  MessageCircle
} from 'lucide-react';

export const Footer: React.FC = () => {
  const { setActiveTab, openSecurityModal } = useApp();

  return (
    <footer className="bg-stone-950 text-stone-300 border-t border-stone-800 text-sm">
      {/* Upper Regional Delivery & Security Strip */}
      <div className="border-b border-stone-800/80 bg-stone-900/60 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-start gap-3.5">
            <Truck className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-stone-100 font-semibold text-sm">Servisa buss līdz namdurvīm</h4>
              <p className="text-stone-400 text-xs mt-1 leading-relaxed">
                Bezmaksas izbraukums un piegāde Ventspils pilsētā, pie Usmas ezera, Talsu novadā un Stendē. Droši vedam uz darbnīcu un atpakaļ.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-stone-100 font-semibold text-sm">VentVelo veikala un servisa garantija</h4>
              <p className="text-stone-400 text-xs mt-1 leading-relaxed">
                2 gadu garantija jauniem velosipēdiem, 6 mēneši līdz 1 gadam lietotajiem velosipēdiem un 2 līdz 12 mēneši visiem veiktajiem darbiem darbnīcā.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <Lock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-stone-100 font-semibold text-sm">Droši norēķini vairākās valūtās</h4>
              <p className="text-stone-400 text-xs mt-1 leading-relaxed">
                {ENABLE_CARD_PAYMENTS
                  ? '256-bitu SSL šifrēti maksājumi EUR, USD, GBP, PLN un SEK valūtās caur Latvijas komercbanku BankLink vai ar bankas karti.'
                  : '256-bitu SSL šifrēti maksājumi EUR, USD, GBP, PLN un SEK valūtās caur Latvijas komercbanku BankLink (MakeCommerce).'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links & Locations */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        
        {/* Col 1: Brand & Atelier */}
        <div className="space-y-4">
          <div className="text-2xl font-bold font-heading text-white">
            <span className="text-amber-500">Vent</span>Velo
          </div>
          <p className="text-stone-400 text-xs leading-relaxed">
            Ventspils velosipēdu darbnīca un salons ar <strong className="text-stone-200">18 gadu pieredzi kopš 2008. gada</strong>. Diagnostika, pilna apkope, maiņas programma (Jūsu vecais velosipēds kā pirmā iemaksa), {ENABLE_INCREDIT_LEASING ? 'jauni velo ar Incredit nomaksu' : 'jauni un pārbaudīti velosipēdi'}, kā arī izbraukuma buss Kurzemē.
          </p>
          <div className="flex items-center gap-2 pt-2 text-xs text-stone-400">
            <CreditCard className="w-4 h-4 text-stone-500 shrink-0" />
            <span>
              {[
                'MakeCommerce · Swedbank · SEB · Citadele · Luminor · Revolut',
                ...(ENABLE_CARD_PAYMENTS ? ['Visa · Mastercard'] : []),
                ...(ENABLE_INCREDIT_LEASING ? ['Incredit'] : []),
              ].join(' · ')}
            </span>
          </div>
        </div>

        {/* Col 2: Physical Workshop */}
        <div className="space-y-3">
          <h4 className="text-stone-100 font-semibold text-xs tracking-wider uppercase">Darbnīcas adrese</h4>
          <div className="space-y-3 text-xs text-stone-400">
            <div className="border border-stone-800 rounded p-2.5 bg-stone-900/40">
              <p className="font-semibold text-stone-200 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-400" />
                VentVelo darbnīca un salons
              </p>
              <p className="mt-0.5">Rindas iela 44, Ventspils, LV-3602 (Pārventa)</p>
              <p className="mt-1">
                <a href="tel:+37127583888" className="text-stone-400 hover:text-amber-400 transition-colors inline-flex items-center gap-1">
                  <Phone className="w-3 h-3" /> +371 27 583 888
                </a>
              </p>
              <p className="text-stone-500 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Pirmd. – Piektd.: 10:00 – 18:00
              </p>
            </div>
          </div>
        </div>

        {/* Col 3: Van Zones */}
        <div className="space-y-3">
          <h4 className="text-stone-100 font-semibold text-xs tracking-wider uppercase">Busa izbraukuma zonas</h4>
          <ul className="space-y-2 text-xs text-stone-400">
            <li className="flex items-center justify-between border-b border-stone-800 pb-1.5">
              <span className="text-stone-300 font-medium">Ventspils un apkārtne</span>
              <span className="text-amber-400">Katru darba dienu</span>
            </li>
            <li className="flex items-center justify-between border-b border-stone-800 pb-1.5">
              <span className="text-stone-300 font-medium">Usmas ezers un pagasts</span>
              <span className="text-amber-400">Pirmd. · Trešd. · Piektd.</span>
            </li>
            <li className="flex items-center justify-between border-b border-stone-800 pb-1.5">
              <span className="text-stone-300 font-medium">Talsi un apkārtne</span>
              <span className="text-amber-400">Otrd. · Ceturtd.</span>
            </li>
            <li className="flex items-center justify-between border-b border-stone-800 pb-1.5">
              <span className="text-stone-300 font-medium">Stende un apkārtne</span>
              <span className="text-amber-400">Otrd. · Ceturtd.</span>
            </li>
            <li className="pt-1 text-[11px] text-amber-400/90 font-medium">
              Izbraukumi norādītajās dienās vai pēc vienošanās.
            </li>
            <li className="text-[11px] text-emerald-400/90 font-medium">
              Uz visām norādītajām pilsētām — bezmaksas izbraukums (€0).
            </li>
          </ul>
        </div>

        {/* Col 4: Navigation & Privacy */}
        <div className="space-y-3">
          <h4 className="text-stone-100 font-semibold text-xs tracking-wider uppercase">Saites un palīdzība</h4>
          <ul className="space-y-2 text-xs text-stone-400">
            <li>
              <button 
                onClick={() => setActiveTab('services')}
                className="hover:text-amber-400 transition-colors cursor-pointer"
              >
                Pieteikt velosipēda apkopi
              </button>
            </li>
            <li>
              <button 
                onClick={() => setActiveTab('bikes')}
                className="hover:text-amber-400 transition-colors cursor-pointer"
              >
                Pārbaudīti velosipēdi ar garantiju
              </button>
            </li>
            <li>
              <button 
                onClick={() => openSecurityModal('payments')}
                className="hover:text-amber-400 transition-colors cursor-pointer"
              >
                Lietošanas un pirkšanas noteikumi
              </button>
            </li>
            <li>
              <button 
                onClick={() => openSecurityModal('returns')}
                className="hover:text-amber-400 transition-colors cursor-pointer"
              >
                Piegādes un atgriešanas noteikumi
              </button>
            </li>
            <li>
              <button 
                onClick={() => openSecurityModal('privacy')}
                className="hover:text-amber-400 transition-colors cursor-pointer flex items-center gap-1.5 text-stone-200 font-semibold"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                <span>Privātuma politika</span>
              </button>
            </li>
          </ul>
          <div className="pt-3 space-y-2 text-xs">
            <div className="text-stone-400 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-amber-400" />
              <a href="mailto:ventspilsvelo@gmail.com" className="hover:text-amber-400 transition-colors">ventspilsvelo@gmail.com</a>
            </div>
            <div>
              <a
                href="https://wa.me/37127583888"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 font-semibold transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Rakstīt WhatsApp meistaram</span>
              </a>
            </div>
          </div>
        </div>

      </div>

      {/* Bottom Bar */}
      <div className="border-t border-stone-800/80 py-4 text-xs text-stone-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© {new Date().getFullYear()} SIA &ldquo;RGS6&rdquo; (VentVelo). Visas tiesības aizsargātas. &ldquo;Olīva&rdquo;, Usmas pag., Ventspils nov.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <span className="text-stone-400">Reģ. Nr. 40103846622 · PVN Nr. LV40103846622</span>
            <span>·</span>
            <button 
              onClick={() => openSecurityModal('all')} 
              className="hover:text-stone-300 transition-colors cursor-pointer"
            >
              Lietošanas noteikumi
            </button>
            <span>·</span>
            <button 
              onClick={() => openSecurityModal('privacy')} 
              className="hover:text-stone-300 transition-colors cursor-pointer font-semibold text-stone-300"
            >
              Privātuma politika
            </button>
            <span>·</span>
            <span className="text-stone-500">
              Tīmekļa vietni izveidoja:{' '}
              <a
                href="https://www.autoglancis.lv/web-izstrade.html"
                target="_blank"
                rel="noopener noreferrer"
                className="text-stone-400 hover:text-stone-300 transition-colors underline decoration-stone-700"
              >
                autoglancis.lv
              </a>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

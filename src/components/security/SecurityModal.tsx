import React from 'react';
import { useApp, SecuritySectionType } from '../../context/AppContext';
import { ENABLE_CARD_PAYMENTS, ENABLE_INCREDIT_LEASING } from '../../config/features';
import { INCREDIT_MANDATORY_WARNING, INCREDIT_REPRESENTATIVE_EXAMPLE } from '../../config/incredit';
import {
  X,
  ShieldCheck,
  Lock,
  CreditCard,
  Truck,
  RotateCcw,
  FileText,
  Building2,
  Check,
  EyeOff,
} from 'lucide-react';

const TABS: { id: SecuritySectionType; label: string }[] = [
  { id: 'all', label: 'Visi noteikumi' },
  { id: 'payments', label: 'Pirkšana un apmaksa' },
  { id: 'delivery', label: 'Piegāde' },
  { id: 'returns', label: 'Atgriešana un garantija' },
  { id: 'privacy', label: 'Privātuma politika' },
];

export const SecurityModal: React.FC = () => {
  const {
    isSecurityModalOpen,
    setIsSecurityModalOpen,
    securityModalSection,
    setSecurityModalSection,
  } = useApp();

  if (!isSecurityModalOpen) return null;

  const show = (section: Exclude<SecuritySectionType, 'all'>) =>
    securityModalSection === 'all' || securityModalSection === section;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white border border-stone-200 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-stone-900 text-white px-5 sm:px-6 py-4 flex items-center justify-between border-b border-stone-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h3 className="font-bold text-base text-white font-heading">
                Noteikumi, drošības un privātuma politika
              </h3>
              <p className="text-[11px] text-stone-400">
                SIA &ldquo;RGS6&rdquo; (VentVelo) · Reģ. Nr. 40103846622 · PVN LV40103846622
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsSecurityModalOpen(false)}
            aria-label="Aizvērt logu"
            className="p-1.5 text-stone-400 hover:text-white rounded-lg hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Filter Bar */}
        <div className="bg-stone-50 border-b border-stone-200 px-5 sm:px-6 py-2.5 flex flex-wrap gap-1.5 shrink-0">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSecurityModalSection(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                securityModalSection === tab.id
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'bg-white text-stone-600 hover:text-stone-950 border border-stone-200 hover:border-stone-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-xs text-stone-700 leading-relaxed">
          {/* Verified Company Legal Card */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 text-stone-900">
            <h4 className="font-bold text-sm text-stone-950 mb-2 flex items-center gap-2 font-heading">
              <Building2 className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Pārdevēja un datu pārziņa rekvizīti</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-stone-700">
              <div>
                <span className="text-stone-500">Nosaukums:</span>{' '}
                <strong className="text-stone-950">SIA &ldquo;RGS6&rdquo;</strong> (zīmols VentVelo)
              </div>
              <div>
                <span className="text-stone-500">Reģ. Nr.:</span>{' '}
                <strong className="font-mono text-stone-950">40103846622</strong>
              </div>
              <div>
                <span className="text-stone-500">PVN maksātāja Nr.:</span>{' '}
                <strong className="font-mono text-stone-950">LV40103846622</strong>
              </div>
              <div>
                <span className="text-stone-500">Tālrunis / WhatsApp:</span>{' '}
                <a href="tel:+37127583888" className="font-semibold text-stone-950 underline">
                  +371 27 583 888
                </a>
              </div>
              <div className="sm:col-span-2">
                <span className="text-stone-500">Juridiskā adrese:</span>{' '}
                <strong className="text-stone-900">
                  &ldquo;Olīva&rdquo;, Usmas pagasts, Ventspils novads, LV-3619, Latvija
                </strong>
              </div>
              <div>
                <span className="text-stone-500">Veikals un darbnīca:</span>{' '}
                <strong className="text-stone-900">Rindas iela 44, Ventspils, LV-3602</strong>
              </div>
              <div>
                <span className="text-stone-500">E-pasts:</span>{' '}
                <a href="mailto:ventspilsvelo@gmail.com" className="font-semibold text-stone-950 underline">
                  ventspilsvelo@gmail.com
                </a>
              </div>
            </div>
          </div>

          {/* 1. Pirkšanas un apmaksas noteikumi */}
          {show('payments') && (
            <section className="space-y-3 border border-stone-200 rounded-xl p-4 sm:p-5 bg-white">
              <h4 className="font-bold text-sm text-stone-950 flex items-center gap-2 font-heading">
                <CreditCard className="w-4 h-4 text-amber-600 shrink-0" />
                <span>1. Pirkšanas un apmaksas noteikumi</span>
              </h4>
              <p className="text-stone-600">
                Visas preču un servisa pakalpojumu cenas interneta veikalā ir norādītas ar iekļautu PVN (21%).
                Norēķinus iespējams veikt EUR, kā arī GBP, USD, PLN un SEK valūtās pēc attiecīgā brīža maiņas kursa.
                Distances pirkuma līgums starp pircēju un SIA &ldquo;RGS6&rdquo; stājas spēkā brīdī, kad pasūtījums ir{' '}
                {ENABLE_INCREDIT_LEASING ? 'apmaksāts vai ir saņemts oficiāls nomaksas līguma apstiprinājums.' : 'apmaksāts.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="bg-stone-50 border border-stone-200 rounded-lg p-3 space-y-1">
                  <div className="font-bold text-stone-900">Drošie norēķinu veidi</div>
                  <ul className="space-y-1 text-stone-600">
                    <li className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>Internetbanka (BankLink):</strong> tiešie maksājumi caur Swedbank, SEB, Citadele un
                        Luminor ar Smart-ID vai kodu kalkulatoru (caur MakeCommerce).
                      </span>
                    </li>
                    {ENABLE_CARD_PAYMENTS && (
                      <li className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>
                          <strong>Bankas karte (Visa / Mastercard):</strong> tūlītēja tiešsaistes apmaksa ar 3D Secure
                          autentifikāciju un PCI-DSS 1. līmeņa drošību caur MakeCommerce.
                        </span>
                      </li>
                    )}
                    {ENABLE_INCREDIT_LEASING && (
                      <li className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>
                          <strong>Incredit nomaksa (līdz 60 mēn.):</strong> pieejama pirkumiem no 70 EUR līdz 10 000 EUR ar Smart-ID QES vai eParaksts mobile parakstīšanu.
                        </span>
                      </li>
                    )}
                  </ul>
                </div>

                <div className="bg-stone-50 border border-stone-200 rounded-lg p-3 space-y-1">
                  <div className="font-bold text-stone-900">Pasūtījumu izpilde un dokumenti</div>
                  <ul className="space-y-1 text-stone-600">
                    <li className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>
                        {ENABLE_INCREDIT_LEASING
                          ? 'Jaunu preču pasūtījumi tiek komplektēti tikai pēc apmaksas vai Incredit līguma apstiprināšanas'
                          : 'Jaunu preču pasūtījumi tiek komplektēti tikai pēc apmaksas saņemšanas'}{' '}
                        (pēcapmaksa skaidrā naudā kurjeram jaunu velosipēdu pasūtījumiem netiek piemērota).
                      </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>
                        Jaunu velosipēdu var pasūtīt rūpnīcas kastē (€0 — jāsaliek pašam) vai pilnībā meistara saliktu un
                        noregulētu (+€35).
                      </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>
                        Vecā velosipēda nodošana kā pirmā iemaksa iespējama tikai klātienē darbnīcā Rindas ielā 44.
                        Elektroniskais PDF rēķins pēc apmaksas tiek automātiski nosūtīts uz norādīto e-pastu.
                      </span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Pirkšana uz nomaksu (sadarbībā ar Incredit) */}
              <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-4 space-y-2 text-stone-700">
                <h5 className="font-bold text-xs sm:text-sm text-stone-950 font-heading">
                  Pirkšana uz nomaksu (sadarbībā ar Incredit)
                </h5>
                <p>
                  Interneta veikalā <strong>ventvelo.lv</strong> un klātienes salonā{' '}
                  <strong>Rindas ielā 44, Ventspilī</strong>, ir iespējams iegādāties velosipēdus un aksesuārus uz
                  nomaksu sadarbībā ar kreditēšanas pakalpojumu sniedzēju{' '}
                  <strong>SIA &ldquo;InCREDIT GROUP&rdquo;</strong> (reģ. nr.{' '}
                  <span className="font-mono">40103307404</span>, speciālā atļauja patērētāju kreditēšanas
                  pakalpojumu sniegšanai Nr. <span className="font-mono">NK-2016-018</span>).
                </p>
                <ul className="space-y-1.5 pl-1">
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Nomaksas nosacījumi:</strong> Pakalpojums pieejams pirkumiem no 70 EUR līdz 10 000 EUR
                      ar atmaksas termiņu līdz 60 mēnešiem. Pirkumiem virs 1400 EUR var tikt piemērota pirmā iemaksa
                      no 10% (kā pirmo iemaksu klātienē salonā iespējams izmantot arī savu veco velosipēdu).
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Prasības pircējam:</strong> Nomaksu var noformēt Latvijas pastāvīgie iedzīvotāji vecumā
                      no 21 līdz 70 gadiem (70 gadiem jābūt sasniegtiem kredīta termiņa beigās) ar deklarētu
                      dzīvesvietu Latvijā un regulāriem oficiāliem ienākumiem.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Noformēšanas gaita:</strong> Pēc pasūtījuma un nomaksas pieteikuma iesniegšanas pircējs
                      saņem kreditēšanas lēmumu īsziņā vai telefoniski. Pozitīva lēmuma gadījumā kredīta līgumu
                      iespējams parakstīt attālināti ar kvalificētu elektronisko parakstu (Smart-ID QES vai eParaksts
                      mobile) vai klātienē, uzrādot derīgu pasi vai eID karti.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Preces saņemšana un garantija:</strong> Prece tiek nodota pircējam (oriģinālajā
                      iepakojumā vai meistara salikta ar garantiju) pēc tam, kad ir parakstīts aizdevuma līgums un
                      veikta pirmā iemaksa (ja tāda piemērota).
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Atteikuma tiesības:</strong> Ja pircējs 14 dienu laikā izmanto likumā noteiktās
                      atteikuma tiesības attālināti iegādātai precei un atgriež nelietotu preci pilnā komplektācijā,
                      SIA &ldquo;RGS6&rdquo; informē SIA &ldquo;InCREDIT GROUP&rdquo; par darījuma atcelšanu, un
                      kredīta līgums tiek izbeigts saskaņā ar tā noteikumiem.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Noformēšanas laiks:</strong> Kredītu iespējams noformēt katru dienu no plkst. 8.00 līdz
                      21.00.
                    </span>
                  </li>
                </ul>
                <p className="text-[11px] text-stone-700 leading-relaxed pt-2 border-t border-emerald-200/80">
                  {INCREDIT_REPRESENTATIVE_EXAMPLE}{' '}
                  <strong className="text-stone-950">GPL: 44,82%.</strong>
                </p>
                <div className="mt-2 bg-white border border-stone-300 rounded-lg px-4 py-2.5 text-center text-sm font-bold text-black">
                  {INCREDIT_MANDATORY_WARNING}
                </div>
              </div>
            </section>
          )}

          {/* 2. Piegādes noteikumi */}
          {show('delivery') && (
            <section className="space-y-3 border border-stone-200 rounded-xl p-4 sm:p-5 bg-white">
              <h4 className="font-bold text-sm text-stone-950 flex items-center gap-2 font-heading">
                <Truck className="w-4 h-4 text-amber-600 shrink-0" />
                <span>2. Piegādes un saņemšanas noteikumi</span>
              </h4>
              <p className="text-stone-600">
                Pasūtītās preces iespējams saņemt klātienē mūsu veikalā-darbnīcā Ventspilī vai izmantot VentVelo
                izbraukuma servisa busa piegādi tieši līdz namdurvīm Kurzemes reģionā.
              </p>

              <div className="overflow-x-auto border border-stone-200 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-stone-100 text-stone-800 border-b border-stone-200">
                      <th className="py-2 px-3 font-semibold">Saņemšanas / piegādes zona</th>
                      <th className="py-2 px-3 font-semibold">Grafiks</th>
                      <th className="py-2 px-3 font-semibold">Preču piegāde</th>
                      <th className="py-2 px-3 font-semibold">Servisa izbraukums (apkopei)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 text-stone-700">
                    <tr>
                      <td className="py-2 px-3 font-medium text-stone-900">Saņemšana Rindas ielā 44, Ventspilī</td>
                      <td className="py-2 px-3">Pirmd.–Piektd. 10:00–18:00</td>
                      <td className="py-2 px-3 font-mono font-semibold text-emerald-700">€0</td>
                      <td className="py-2 px-3">Vienmēr bez maksas</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-medium text-stone-900">Servisa buss — Ventspils un apkārtne</td>
                      <td className="py-2 px-3">Katru darba dienu</td>
                      <td className="py-2 px-3 font-mono font-semibold text-emerald-700">€0</td>
                      <td className="py-2 px-3 text-emerald-700 font-medium">Bezmaksas izbraukums</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-medium text-stone-900">Servisa buss — Usma un pagasts</td>
                      <td className="py-2 px-3">Pirmd., Trešd., Piektd.</td>
                      <td className="py-2 px-3 font-mono font-semibold text-emerald-700">€0</td>
                      <td className="py-2 px-3 text-emerald-700 font-medium">Bezmaksas izbraukums</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-medium text-stone-900">Servisa buss — Talsi un apkārtne</td>
                      <td className="py-2 px-3">Otrd., Ceturtd.</td>
                      <td className="py-2 px-3 font-mono font-semibold text-emerald-700">€0</td>
                      <td className="py-2 px-3 text-emerald-700 font-medium">Bezmaksas izbraukums</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-medium text-stone-900">Servisa buss — Stende un apkārtne</td>
                      <td className="py-2 px-3">Otrd., Ceturtd.</td>
                      <td className="py-2 px-3 font-mono font-semibold text-emerald-700">€0</td>
                      <td className="py-2 px-3 text-emerald-700 font-medium">Bezmaksas izbraukums</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-stone-500">
                Pirms busa izbraukuma šoferis vai meistars sazinās ar klientu pa norādīto tālruni, lai precizētu ierašanās
                laiku. Saņemot preci, lūdzam pārbaudīt tās komplektāciju un vizuālo stāvokli.
              </p>
            </section>
          )}

          {/* 3. Preču atgriešanas noteikumi un garantija */}
          {show('returns') && (
            <section className="space-y-3 border border-stone-200 rounded-xl p-4 sm:p-5 bg-white">
              <h4 className="font-bold text-sm text-stone-950 flex items-center gap-2 font-heading">
                <RotateCcw className="w-4 h-4 text-amber-600 shrink-0" />
                <span>3. Preču atgriešanas noteikumi, atteikuma tiesības un garantija</span>
              </h4>
              <div className="space-y-2 text-stone-600">
                <p>
                  <strong className="text-stone-900">14 dienu atteikuma tiesības:</strong> Saskaņā ar LR Patērētāju
                  tiesību aizsardzības likumu un MK noteikumiem Nr. 255 patērētājam (fiziskai personai) ir tiesības 14
                  kalendāro dienu laikā no preces saņemšanas dienas atkāpties no distances līguma, neminot iemeslu.
                </p>
                <ul className="space-y-1.5 pl-1">
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Preces stāvoklis:</strong> Atgriežamajai precei jābūt nelietotai, tīrai, bez mehāniskiem
                      bojājumiem, pilnā komplektācijā un oriģinālajā iepakojumā ar nesabojātām drošības birkām.
                      Izmēģināt preci drīkst tikai tiktāl, cik tas nepieciešams tās īpašību pārbaudei (braukšana pa
                      ielu vai nolietojuma pēdas uz riepām/transmisijas neatbilst pārbaudei).
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Atgriešanas kārtība un izmaksas:</strong> Lai pieteiktu atgriešanu, rakstiet uz{' '}
                      <a href="mailto:ventspilsvelo@gmail.com" className="underline font-semibold text-stone-900">
                        ventspilsvelo@gmail.com
                      </a>
                      , norādot pasūtījuma numuru un pirkuma rēķinu, un nogādājiet preci uz Rindas ielu 44, Ventspilī
                      (vai vienojieties par busa savākšanu). Preces atgriešanas tiešās transporta izmaksas sedz pircējs,
                      izņemot gadījumus, kad piegādāta kļūdaina vai ražošanas brāķim atbilstoša prece.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Naudas atmaksa:</strong> Pēc preces saņemšanas un stāvokļa pārbaudes SIA &ldquo;RGS6&rdquo;
                      14 kalendāro dienu laikā atmaksā samaksāto summu uz to pašu bankas kontu vai karti, no kuras tika
                      veikts maksājums.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Garantija:</strong> VentVelo veikala un servisa garantija: saliktiem un pārbaudītiem
                      jauniem velosipēdiem (+€35) tiek nodrošināta <strong>24 mēnešu garantija</strong>, lietotajiem
                      velosipēdiem — <strong>6 mēnešu līdz 1 gada garantija</strong>, bet servisa darbiem —{' '}
                      <strong>2 līdz 12 mēnešu</strong> garantija. Jauniem velosipēdiem oriģinālajā kastē (€0)
                      montāžu un regulēšanu veic pircējs.
                    </span>
                  </li>
                </ul>
              </div>
            </section>
          )}

          {/* 4. Privātuma politika (www.ventvelo.lv) */}
          {show('privacy') && (
            <section className="space-y-4 border border-stone-200 rounded-xl p-4 sm:p-5 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
                <h4 className="font-bold text-sm sm:text-base text-stone-950 flex items-center gap-2 font-heading">
                  <FileText className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>4. Privātuma politika (www.ventvelo.lv)</span>
                </h4>
                <span className="text-[11px] font-medium text-stone-500">
                  SIA &ldquo;RGS6&rdquo; · Reģ. Nr. 40103846622
                </span>
              </div>

              {/* 1. Vispārīgie noteikumi */}
              <div className="space-y-2 text-stone-700">
                <h5 className="font-bold text-xs sm:text-sm text-stone-950 font-heading">
                  1. Vispārīgie noteikumi
                </h5>
                <p>
                  <strong>1.1.</strong> Šī Privātuma politika apraksta, kā{' '}
                  <strong>
                    SIA &ldquo;RGS6&rdquo;, reģ. Nr. 40103846622, juridiskā adrese: &ldquo;Olīva&rdquo;, Usmas
                    pagasts, Ventspils novads, LV-3619, Latvija
                  </strong>{' '}
                  (turpmāk saukts arī &ndash; &ldquo;Datu pārzinis&rdquo;) iegūst, apstrādā un glabā personas datus, ko{' '}
                  <strong>VentVelo interneta veikals (www.ventvelo.lv)</strong> iegūst no saviem klientiem un
                  personām, kas apmeklē interneta mājaslapu (turpmāk saukti &ndash; &ldquo;Datu subjekts&rdquo; vai
                  &ldquo;Jūs&rdquo;).
                </p>
                <p>
                  <strong>1.2.</strong> Personas dati ir jebkura informācija attiecībā uz identificētu vai
                  identificējamu fizisku personu, t. i., Datu subjektu. Apstrāde ir jebkura ar personas datiem saistīta
                  darbība, piemēram, iegūšana, ierakstīšana, pārveidošana, izmantošana, skatīšana, dzēšana vai
                  iznīcināšana.
                </p>
                <p>
                  <strong>1.3.</strong> Datu pārzinis ievēro likumdošanā paredzētos datu apstrādes principus un spēj
                  apstiprināt, ka personas dati tiek apstrādāti saskaņā ar spēkā esošo likumdošanu.
                </p>
              </div>

              {/* 2. Personas datu iegūšana, apstrāde un glabāšana */}
              <div className="space-y-2 text-stone-700 pt-2 border-t border-stone-100">
                <h5 className="font-bold text-xs sm:text-sm text-stone-950 font-heading">
                  2. Personas datu iegūšana, apstrāde un glabāšana
                </h5>
                <p>
                  <strong>2.1.</strong> Personu identificējošu informāciju Datu pārzinis iegūst, apstrādā un glabā,
                  galvenokārt izmantojot internetveikala vietni{' '}
                  <span className="font-medium text-stone-900">www.ventvelo.lv</span> un e-pastu (
                  <a href="mailto:ventspilsvelo@gmail.com" className="underline font-medium text-stone-900">
                    ventspilsvelo@gmail.com
                  </a>
                  ), kā arī klātienē veikalā-darbnīcā Rindas ielā 44, Ventspilī, noformējot servisa pieņemšanas{' '}
                  {ENABLE_INCREDIT_LEASING ? 'pieteikumus, pirkuma vai nomaksas dokumentus' : 'pieteikumus un pirkuma dokumentus'} un veicot saziņu pa tālruni vai WhatsApp.
                </p>
                <p>
                  <strong>2.2.</strong> Apmeklējot un izmantojot internetveikalā sniegtos pakalpojumus, Jūs piekrītat, ka
                  jebkura sniegtā informācija tiek izmantota un pārvaldīta atbilstoši Privātuma politikā noteiktajiem
                  mērķiem.
                </p>
                <p>
                  <strong>2.3.</strong> Datu subjekts ir atbildīgs par to, lai iesniegtie personas dati būtu pareizi,
                  precīzi un pilnīgi. Apzināta nepatiesas informācijas sniegšana tiek uzskatīta par mūsu Privātuma
                  politikas pārkāpumu. Datu subjektam ir pienākums nekavējoties paziņot Datu pārzinim par jebkurām
                  izmaiņām iesniegtajos personas datos.
                </p>
                <p>
                  <strong>2.4.</strong> Datu pārzinis nav atbildīgs par zaudējumiem, kas nodarīti Datu subjektam vai
                  trešajām personām, ja tie radušies nepatiesi iesniegtu personas datu dēļ.
                </p>
              </div>

              {/* 3. Klientu personas datu apstrāde */}
              <div className="space-y-2.5 text-stone-700 pt-2 border-t border-stone-100">
                <h5 className="font-bold text-xs sm:text-sm text-stone-950 font-heading">
                  3. Klientu personas datu apstrāde
                </h5>
                <p>
                  <strong>3.1.</strong> Datu pārzinis var apstrādāt šādus personas datus:
                </p>
                <ul className="pl-4 space-y-1 text-stone-600">
                  <li>
                    <strong>3.1.1.</strong> Vārds, uzvārds (un juridiskām personām &ndash; uzņēmuma nosaukums,
                    reģistrācijas/PVN numurs);
                  </li>
                  <li>
                    <strong>3.1.2.</strong> Kontaktinformācija (e-pasta adrese un tālruņa numurs);
                  </li>
                  <li>
                    <strong>3.1.3.</strong> Darījuma un piegādes dati (iegādātās preces vai servisa pakalpojumi,
                    piegādes/savākšanas adrese, vēlamais savākšanas laiks, velosipēda marka/modelis un rāmja numurs,
                    cena, maksājuma veids u.tml.);
                  </li>
                  <li>
                    <strong>3.1.4.</strong> Jebkura cita informācija, kura iesniegta mums vietnes piedāvāto
                    pakalpojumu un preču iegādes laikā vai sazinoties ar mums (t.sk. piezīmes servisa busa šoferim vai
                    piekrišana jaunumu saņemšanai).
                  </li>
                </ul>

                <p>
                  <strong>3.2.</strong> Papildus iepriekšminētajam, Datu pārzinim ir tiesības pārbaudīt iesniegto datu
                  precizitāti, izmantojot publiski pieejamos reģistrus.
                </p>

                <p>
                  <strong>3.3.</strong> Personas datu apstrādes juridiskais pamats ir Vispārīgās datu aizsardzības
                  regulas 6. panta 1. punkta a), b), c) un f) apakšpunkts:
                </p>
                <ul className="pl-4 space-y-1 text-stone-600">
                  <li>
                    <strong>a)</strong> datu subjekts ir devis piekrišanu savu personas datu apstrādei vienam vai
                    vairākiem konkrētiem nolūkiem;
                  </li>
                  <li>
                    <strong>b)</strong> apstrāde ir vajadzīga līguma, kura līgumslēdzēja puse ir datu subjekts, izpildei
                    vai pasākumu veikšanai pēc datu subjekta pieprasījuma pirms līguma noslēgšanas;
                  </li>
                  <li>
                    <strong>c)</strong> apstrāde ir vajadzīga, lai izpildītu uz pārzini attiecināmu juridisku pienākumu;
                  </li>
                  <li>
                    <strong>f)</strong> apstrāde ir vajadzīga pārziņa vai trešās personas leģitīmo interešu ievērošanai,
                    izņemot, ja datu subjekta intereses vai pamattiesības un pamatbrīvības, kurām nepieciešama personas
                    datu aizsardzība, ir svarīgākas par šādām interesēm, jo īpaši, ja datu subjekts ir bērns.
                  </li>
                </ul>

                <p>
                  <strong>3.4.</strong> Datu pārzinis glabā un apstrādā Datu subjekta personas datus, kamēr pastāv
                  vismaz viens no zemāk norādītajiem kritērijiem:
                </p>
                <ul className="pl-4 space-y-1 text-stone-600">
                  <li>
                    <strong>3.4.1.</strong> Personas dati nepieciešami tiem nolūkiem, kam tie saņemti;
                  </li>
                  <li>
                    <strong>3.4.2.</strong> Kamēr ārējos normatīvajos aktos noteiktajā kārtībā Datu pārzinis un/vai
                    Datu subjekts var realizēt savas leģitīmās intereses, kā piemēram, iesniegt iebildumus vai celt vai
                    vest prasību tiesā;
                  </li>
                  <li>
                    <strong>3.4.3.</strong> Kamēr pastāv juridisks pienākums datus glabāt, kā piemēram, saskaņā ar
                    Grāmatvedības likumu (5 gadus);
                  </li>
                  <li>
                    <strong>3.4.4.</strong> Kamēr ir spēkā Datu subjekta piekrišana attiecīgajai personas datu
                    apstrādei, ja nepastāv cits personas datu apstrādes likumīgs pamats.
                  </li>
                </ul>
                <p className="text-stone-600">
                  Izbeidzoties šajā punktā minētajiem apstākļiem, izbeidzas arī Datu subjekta personas datu glabāšanas
                  termiņš un visi attiecīgie personas dati tiek neatgriezeniski izdzēsti no datoru sistēmām un
                  elektroniskajiem un/vai papīra dokumentiem, kas saturējuši attiecīgos personas datus vai arī šie
                  dokumenti tiek anonimizēti.
                </p>

                <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3.5 text-stone-800 space-y-2">
                  <p>
                    <strong>3.5.</strong> Lai pildītu savas saistības pret Jums, Datu pārzinim ir tiesības nodot Jūsu
                    personas datus sadarbības partneriem, datu apstrādātājiem, kas veic nepieciešamo datu apstrādi mūsu
                    uzdevumā, piemēram, grāmatvežiem, kurjerdienestiem u.c. Datu apstrādātājs ir personas datu pārzinis.{' '}
                    <strong className="text-stone-950">
                      Maksājumu apstrādi nodrošina maksājumu platforma{' '}
                      <a
                        href="https://makecommerce.lv/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline text-emerald-900 hover:text-emerald-700"
                      >
                        https://makecommerce.lv/
                      </a>
                      , tāpēc mūsu uzņēmums maksājumu izpildei nepieciešamos personas datus nodod platformas īpašniekam
                      Maksekeskus AS.
                    </strong>
                  </p>
                  <div className="pt-2 border-t border-emerald-200/80 space-y-1.5 text-stone-800">
                    <p className="font-bold text-stone-950">
                      Personas datu nodošana finanšu un kreditēšanas partneriem
                    </p>
                    <p>
                      Gadījumā, ja pircējs izvēlas norēķināties par preci, izmantojot nomaksas pakalpojumu, SIA
                      &ldquo;RGS6&rdquo; (pamatojoties uz pircēja sniegto piekrišanu un līguma sagatavošanas
                      nepieciešamību) nodod pircēja vārdu, uzvārdu, personas kodu, kontaktinformāciju, ienākumu un
                      pasūtījuma datus sadarbības partnerim <strong>SIA &ldquo;InCREDIT GROUP&rdquo;</strong> (reģ. nr.{' '}
                      <span className="font-mono">40103307404</span>, adrese: Krišjāņa Barona iela 130 k-4, Rīga,
                      LV-1012).
                    </p>
                    <p>
                      SIA &ldquo;InCREDIT GROUP&rdquo; kā patstāvīgs datu pārzinis apstrādā šos datus klienta
                      identifikācijai, maksātspējas izvērtēšanai (tostarp veicot pieprasījumus valsts reģistros un
                      kredītinformācijas birojos) un kreditēšanas līguma noslēgšanai. Plašāka informācija par datu
                      apstrādi pieejama{' '}
                      <a
                        href="https://www.incredit.lv/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline text-emerald-900 hover:text-emerald-700 font-semibold"
                      >
                        Incredit privātuma politikā
                      </a>
                      .
                    </p>
                  </div>
                  <p className="text-stone-700 pt-1">
                    Pēc pieprasījuma mēs varam nodot Jūsu personas datus valsts un tiesībsargājošajām iestādēm, lai
                    nepieciešamības gadījumā aizstāvētu savas juridiskās intereses, sastādot, iesniedzot un aizstāvot
                    juridiskas prasības.
                  </p>
                </div>

                <p>
                  <strong>3.6.</strong> Apstrādājot un glabājot personas datus, Datu pārzinis īsteno organizatoriskos un
                  tehniskos pasākumus, lai nodrošinātu personas datu aizsardzību pret nejaušu vai nelikumīgu
                  iznīcināšanu, mainīšanu, izpaušanu un jebkādu citu nelikumīgu apstrādi.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="border border-stone-200 rounded-xl p-3 space-y-1 bg-stone-50/60">
                    <div className="font-bold text-stone-900 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>256-bitu TLS / SSL šifrēšana</span>
                    </div>
                    <p className="text-stone-600">
                      Datu apmaiņa starp pārlūku, veikalu un MakeCommerce maksājumu platformu ir šifrēta ar HTTPS / TLS
                      1.3.
                    </p>
                  </div>
                  <div className="border border-stone-200 rounded-xl p-3 space-y-1 bg-stone-50/60">
                    <div className="font-bold text-stone-900 flex items-center gap-1.5">
                      <EyeOff className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>Karšu dati un sīkdatnes</span>
                    </div>
                    <p className="text-stone-600">
                      SIA &ldquo;RGS6&rdquo; neuzglabā karšu numurus vai CVC kodus. Vietne izmanto tikai tehniski
                      nepieciešamās sīkdatnes groza un valūtas darbībai.
                    </p>
                  </div>
                </div>
              </div>

              {/* 4. Datu subjekta tiesības */}
              <div className="space-y-2 text-stone-700 pt-2 border-t border-stone-100">
                <h5 className="font-bold text-xs sm:text-sm text-stone-950 font-heading">
                  4. Datu subjekta tiesības
                </h5>
                <p>
                  <strong>4.1.</strong> Saskaņā ar Vispārīgo datu aizsardzības regulu un Latvijas Republikas tiesību
                  aktiem Jums ir tiesības:
                </p>
                <ul className="pl-4 space-y-1 text-stone-600">
                  <li>
                    <strong>4.1.1.</strong> Piekļūt saviem personas datiem, saņemt informāciju par to apstrādi, kā arī
                    pieprasīt Jūsu personas datu kopiju elektroniskā formātā un tiesības uz šo datu nodošanu citam
                    pārzinim (datu pārnesamība);
                  </li>
                  <li>
                    <strong>4.1.2.</strong> Pieprasīt labot nepareizus, neprecīzus vai nepilnīgus personas datus;
                  </li>
                  <li>
                    <strong>4.1.3.</strong> Dzēst savus personas datus (&ldquo;tikt aizmirstam&rdquo;), izņemot
                    gadījumus, kad likums pieprasa saglabāt datus;
                  </li>
                  <li>
                    <strong>4.1.4.</strong> Atsaukt savu iepriekš sniegto piekrišanu personas datu apstrādei;
                  </li>
                  <li>
                    <strong>4.1.5.</strong> Ierobežot savu datu apstrādi &ndash; tiesības pieprasīt, lai mēs īslaicīgi
                    pavisam pārtraucam apstrādāt visus Jūsu personas datus;
                  </li>
                  <li>
                    <strong>4.1.6.</strong> Vērsties Datu valsts inspekcijā (www.dvi.gov.lv).
                  </li>
                </ul>
                <p>
                  Pieprasījumu par savu tiesību īstenošanu varat iesniegt, aizpildot formu klātienē{' '}
                  <strong>Rindas ielā 44, Ventspilī, LV-3602</strong> (vai nosūtot uz juridisko adresi &ldquo;Olīva&rdquo;,
                  Usmas pag., Ventspils nov., LV-3619), vai arī iesūtot pieprasījumu elektroniski, rakstot uz klientu
                  atbalsta dienestu{' '}
                  <a href="mailto:ventspilsvelo@gmail.com" className="underline font-semibold text-stone-900">
                    ventspilsvelo@gmail.com
                  </a>
                  .
                </p>
              </div>

              {/* 5. Nobeiguma noteikumi */}
              <div className="space-y-2 text-stone-700 pt-2 border-t border-stone-100">
                <h5 className="font-bold text-xs sm:text-sm text-stone-950 font-heading">
                  5. Nobeiguma noteikumi
                </h5>
                <p>
                  <strong>5.1.</strong> Šī Privātuma politika izstrādāta saskaņā ar Eiropas Parlamenta un Padomes regulu
                  (ES) 2016/679 (2016. gada 27. aprīlis) par fizisku personu aizsardzību attiecībā uz personas datu
                  apstrādi un šādu datu brīvu apriti un ar ko atceļ Direktīvu 95/46/EK (Vispārīgā datu aizsardzības
                  regula), kā arī Latvijas Republikas un Eiropas Savienības spēkā esošajiem likumiem.
                </p>
                <p>
                  <strong>5.2.</strong> Datu pārzinim ir tiesības veikt izmaiņas vai papildinājumus Privātuma politikā
                  jebkurā brīdī un bez iepriekšēja brīdinājuma. Labojumi stājas spēkā pēc to publicēšanas mājas lapā{' '}
                  <strong className="text-stone-900">www.ventvelo.lv</strong>.
                </p>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-stone-200">
                <div className="font-bold text-stone-900 font-heading">Darbnīcas un servisa busa fiziskā drošība:</div>
                <ul className="space-y-1 text-stone-600">
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Servisa busiņš ir aprīkots ar GPS izsekošanu un drošiem iekšējiem rāmju stiprinājumiem.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Darbnīcā Ventspilī (Rindas ielā 44) ir 24/7 apsardzes signalizācija un apdrošināta telpa.</span>
                  </li>
                </ul>
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="bg-stone-50 px-5 sm:px-6 py-3 border-t border-stone-200 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-stone-500 hidden sm:inline">
            SIA &ldquo;RGS6&rdquo; · Reģ. Nr. 40103846622 · Atjaunots 2026
          </span>
          <button
            type="button"
            onClick={() => setIsSecurityModalOpen(false)}
            className="ml-auto px-5 py-2 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg cursor-pointer"
          >
            Sapratu, aizvērt
          </button>
        </div>
      </div>
    </div>
  );
};

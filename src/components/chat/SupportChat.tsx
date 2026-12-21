import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { ENABLE_INCREDIT_LEASING } from '../../config/features';
import { ChatMessage } from '../../types';
import { 
  MessageSquare, 
  X, 
  Send, 
  MessageCircle,
  ExternalLink
} from 'lucide-react';

const WHATSAPP_URL = 'https://wa.me/37127583888';

export const SupportChat: React.FC = () => {
  const { openBookingWithService, setActiveTab } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm_1',
      sender: 'assistant',
      senderName: 'Raivis (VentVelo galvenais meistars)',
      text: ENABLE_INCREDIT_LEASING
        ? 'Čau! Esmu Raivis no VentVelo darbnīcas (strādājam Ventspilī jau 18 gadus!). Kā varu palīdzēt – meklē jaunu MTB, Gravel, pilsētas vai bērnu riteni, interesē salikšana par €35 ar garantiju, līzings vai servisa busiņš?'
        : 'Čau! Esmu Raivis no VentVelo darbnīcas (strādājam Ventspilī jau 18 gadus!). Kā varu palīdzēt – meklē jaunu MTB, Gravel, pilsētas vai bērnu riteni, interesē salikšana par €35 ar garantiju vai servisa busiņš?',
      timestamp: 'Tikko',
      quickReplies: [
        'Kaste €0 vai salikts €35?',
        'Jūsu vecais velosipēds kā pirmā iemaksa',
        ...(ENABLE_INCREDIT_LEASING ? ['Incredit nomaksa'] : []),
        'Kā darbojas servisa busiņš?',
      ],
    },
  ]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSend = (textToSend?: string) => {
    const query = textToSend || input;
    if (!query.trim()) return;

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      senderName: 'Tu',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const reply = generateMechanicAnswer(query);
      const assistantMsg: ChatMessage = {
        id: `asst_${Date.now()}`,
        sender: 'assistant',
        senderName: 'Raivis (VentVelo)',
        text: reply.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        quickReplies: reply.quickReplies,
      };
      setMessages(prev => [...prev, assistantMsg]);
      setIsTyping(false);
    }, 600);
  };

  const generateMechanicAnswer = (query: string): { text: string; quickReplies?: string[] } => {
    const q = query.toLowerCase();

    if (q.includes('īr') || q.includes('iznomāt') || q.includes('rent') || (q.includes('nom') && !q.includes('nomaks'))) {
      return {
        text: ENABLE_INCREDIT_LEASING
          ? 'Velosipēdu noma pašlaik īslaicīgi nav pieejama, kamēr atjaunojam nomas parku. Tikmēr vari apskatīt jaunus un pārbaudītus velosipēdus pārdošanā ar Incredit nomaksu vai pieteikt velosipēda servisu un busiņu!'
          : 'Velosipēdu noma pašlaik īslaicīgi nav pieejama, kamēr atjaunojam nomas parku. Tikmēr vari apskatīt jaunus un pārbaudītus velosipēdus pārdošanā vai pieteikt velosipēda servisu un busiņu!',
        quickReplies: ['Velosipēdi pārdošanā', 'Pieteikt servisa busiņu'],
      };
    }

    if (q.includes('kast') || q.includes('salik') || q.includes('mont') || q.includes('35')) {
      return {
        text: 'Piedāvājam divus velosipēda saņemšanas veidus:\n1. Oriģinālajā iepakojumā (kastē) — €0, pašam jāsamontē un jānoregulē.\n2. Salikts un pārbaudīts (+€35) — ar 24 mēnešu VentVelo veikala un servisa garantiju, bremžu un pārslēdzēju pārbaudi, kā arī piegādi ar mūsu busiņu vai gatavu saņemšanai Rindas ielā 44!',
        quickReplies: ENABLE_INCREDIT_LEASING
          ? ['Skatīt velosipēdus', 'Incredit nomaksa']
          : ['Skatīt velosipēdus', 'Jūsu vecais velosipēds kā pirmā iemaksa'],
      };
    }

    if (q.includes('vec') || q.includes('maiņ') || q.includes('novērt')) {
      return {
        text: 'Jā! Savu veco velosipēdu vari nodot kā pirmo iemaksu tikai klātienē mūsu veikalā Rindas ielā 44, Ventspilī. 15 minūšu laikā uz vietas novērtēsim tā stāvokli un uzreiz samazināsim jaunā Raymon, Unibike, Romet, Tabou vai Ecobike riteņa cenu.',
        quickReplies: ENABLE_INCREDIT_LEASING
          ? ['Skatīt velosipēdus', 'Incredit nomaksa']
          : ['Skatīt velosipēdus', 'Kā darbojas servisa busiņš?'],
      };
    }

    if (q.includes('incredit') || q.includes('līzing') || q.includes('nomaks')) {
      if (!ENABLE_INCREDIT_LEASING) {
        return {
          text: 'Nomaksas un līzinga opcija tiešsaistē pašlaik ir īslaicīgi atspējota. Šobrīd vari ērti apmaksāt caur Internetbanku (BankLink: Swedbank, SEB, Citadele, Luminor u.c.) vai nodot veco riteni kā iemaksu klātienē Rindas ielā 44!',
          quickReplies: ['Skatīt velosipēdus', 'Jūsu vecais velosipēds kā pirmā iemaksa'],
        };
      }
      return {
        text: 'Visus jaunos velosipēdus (kalnu MTB, gravel, pilsētas un bērnu) vari iegādāties ar ērtu Incredit nomaksu:\n• Atmaksas termiņš no 6 līdz 36 mēnešiem, pirmā iemaksa no €0.\n• Līguma parakstīšana attālināti ar Smart-ID / eParaksts vai klātienē Rindas ielā 44.',
        quickReplies: ['Skatīt velosipēdus', 'Jūsu vecais velosipēds kā pirmā iemaksa'],
      };
    }

    if (q.includes('buss') || q.includes('busiņ') || q.includes('savāk') || q.includes('usm') || q.includes('tals') || q.includes('stend') || q.includes('piegād') || q.includes('van')) {
      return {
        text: 'Mūsu aprīkotais Mercedes Sprinter servisa buss regulāri apkalpo Ventspili (katru darba dienu), Usmas ezera apkārtni (pirmdienās, trešdienās, piektdienās), kā arī Talsu novadu un Stendi (otrdienās un ceturtdienās). Savācam ričuku tieši pie durvīm un atvedam atpakaļ gatavu braukšanai!\n\nBrauciena maksa: Ventspilī, Usmā, Talsos un Stendē — BEZMAKSAS izbraukums (€0).',
        quickReplies: ['Pieteikt servisa busiņu', 'Skatīt pakalpojumu cenas'],
      };
    }

    if (q.includes('ķēd') || q.includes('lec') || q.includes('ātrum') || q.includes('pārslēdz') || q.includes('zobrat')) {
      return {
        text: 'Ja ķēde lec pie stiprāka uzspiediena, parasti ķēde ir izstiepusies vai ieliekta pārslēdzēja auss. Mūsu Standarta apkopē (€59) un Kapitālajā remontā (€119) visu iztaisnojam un noregulējam. VentVelo darbnīcā strādājam jau 18 gadus!',
        quickReplies: ['Pieteikt Standarta apkopi', 'Darbnīcas adrese un darba laiks'],
      };
    }

    if (q.includes('darba laik') || q.includes('laik') || q.includes('adres') || q.includes('kur atrodaties') || q.includes('filiāl') || q.includes('18')) {
      return {
        text: 'VentVelo strādā Ventspilī jau 18 gadus (kopš 2008. gada)! Mūsu darbnīca un velosalons atrodas Ventspilī, Rindas ielā 44 (Pārventā).\nDarba laiks: Pirmd.–Piektd. 10:00–18:00 (Sestd. 10:00–15:00), tālr. +371 27 583 888, e-pasts: ventspilsvelo@gmail.com.',
        quickReplies: ['Pieteikt servisa busiņu', 'Skatīt velosipēdus'],
      };
    }

    if (q.includes('garantij') || q.includes('drošīb') || q.includes('sertifikāt')) {
      return {
        text: 'Izvēloties saliktu un pārbaudītu velosipēdu (+€35), saņem 24 mēnešu VentVelo veikala un servisa garantiju un gatavu braucamo. Pasūtot velosipēdu oriģinālajā kastē (€0), montāža jāveic pašam. Remontdarbiem nodrošinām 2 līdz 12 mēnešu veikala un servisa garantiju.',
        quickReplies: ['Skatīt velosipēdus', 'Pieteikt apkopi'],
      };
    }

    if (q.includes('cen') || q.includes('maksā') || q.includes('izmak')) {
      return {
        text: 'Darbu izcenojumi ir skaidri un noapaļoti bez centiem:\n• Sezonas drošības apkope: €29\n• Standarta pilnā apkope: €59 (populārākā izvēle)\n• Kapitālais remonts un pārlasīšana: €119\n• E-skrejriteņu un elektrovelo diagnostika: €49\nJauniem velosipēdiem salikšana ar garantiju: +€35.',
        quickReplies: ['Pieteikt servisu tagad', 'Par servisa busiņu'],
      };
    }

    if (q.includes('skrejrit') || q.includes('baterij') || q.includes('xiaomi') || q.includes('bosch') || q.includes('elektro')) {
      return {
        text: 'Jā, mēs esam sertificēti Bosch, Shimano STEPS un Bafang e-velo sistēmām, kā arī apkalpojam Xiaomi un Segway e-skrejriteņus. Pārbaudām šūnu sprieguma līdzsvaru un atjaunojam mitruma aizsardzību.',
        quickReplies: ['Pieteikt e-skrejriteņa pārbaudi', 'Skatīt elektrovelo'],
      };
    }

    return {
      text: ENABLE_INCREDIT_LEASING
        ? 'Paldies par jautājumu! VentVelo darbojas jau 18 gadus Ventspilī, Rindas ielā 44. Piedāvājam jaunus velosipēdus ar Incredit nomaksu un pilnu servisu ar busiņu Kurzemē. Saziņai ar meistaru Raivi raksti mums arī tieši WhatsApp!'
        : 'Paldies par jautājumu! VentVelo darbojas jau 18 gadus Ventspilī, Rindas ielā 44. Piedāvājam jaunus velosipēdus ar ātru tiešsaistes apmaksu un pilnu servisu ar busiņu Kurzemē. Saziņai ar meistaru Raivi raksti mums arī tieši WhatsApp!',
      quickReplies: ['Kaste €0 vai salikts €35?', 'Velosipēdi pārdošanā', 'Pieteikt servisa busiņu'],
    };
  };

  return (
    <>
      {/* Floating Trigger Button — Left on mobile, Right on desktop */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-5 left-4 sm:left-auto sm:bottom-6 sm:right-6 z-40 bg-stone-900 hover:bg-stone-800 text-white p-3.5 rounded-full shadow-xl border border-stone-700 flex items-center gap-2 cursor-pointer transition-transform hover:scale-105"
          aria-label="Atvērt VentVelo darbnīcas čatu"
        >
          <MessageSquare className="w-5 h-5 text-amber-400" />
          <span className="text-xs font-semibold pr-1 hidden sm:inline">Jautā meistaram Raivim</span>
        </button>
      )}

      {/* Chat Window — Left on mobile, Right on desktop */}
      {isOpen && (
        <div className="fixed bottom-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 z-50 w-[92vw] sm:w-96 max-w-sm h-[520px] bg-white border border-stone-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          
          {/* Chat Header */}
          <div className="bg-stone-900 text-white p-4 flex items-center justify-between border-b border-stone-800 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-amber-500 text-stone-950 font-bold flex items-center justify-center text-xs">
                VV
              </div>
              <div>
                <h3 className="font-bold text-sm text-white font-heading">VentVelo meistara galds</h3>
                <p className="text-[11px] text-amber-400">
                  Raivis · 18 gadu pieredze
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold rounded-lg transition-colors"
                title="Rakstīt uz WhatsApp"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 text-stone-400 hover:text-white rounded-lg hover:bg-stone-800 transition-colors cursor-pointer"
                aria-label="Aizvērt čatu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="p-4 overflow-y-auto flex-1 space-y-3 bg-stone-50 text-xs">
            {messages.map(msg => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl p-3 leading-relaxed whitespace-pre-line ${
                    msg.sender === 'user'
                      ? 'bg-stone-900 text-white rounded-tr-xs'
                      : 'bg-white border border-stone-200 text-stone-800 rounded-tl-xs shadow-xs'
                  }`}
                >
                  <p>{msg.text}</p>
                </div>

                <span className="text-[10px] text-stone-400 mt-1 px-1">
                  {msg.senderName} · {msg.timestamp}
                </span>

                {/* Quick replies */}
                {msg.quickReplies && msg.quickReplies.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {msg.quickReplies.map((qr, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          if (qr === 'Pieteikt servisa busiņu' || qr === 'Pieteikt Standarta apkopi' || qr === 'Pieteikt servisu tagad' || qr === 'Pieteikt e-skrejriteņa pārbaudi' || qr === 'Pieteikt apkopi') {
                            openBookingWithService();
                            setIsOpen(false);
                          } else if (qr === 'Skatīt velosipēdus' || qr === 'Velosipēdi pārdošanā' || qr === 'Skatīt elektrovelo') {
                            setActiveTab('bikes');
                            setIsOpen(false);
                          } else {
                            handleSend(qr);
                          }
                        }}
                        className="text-[11px] font-medium bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/80 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                      >
                        {qr}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="flex items-center gap-1.5 text-stone-500 text-xs italic">
                <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce delay-150" />
                <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce delay-300" />
                <span>Meistars Raivis raksta atbildi...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Direct WhatsApp Banner */}
          <div className="px-3 py-2 bg-emerald-50 border-t border-emerald-200 flex items-center justify-between text-[11px] shrink-0">
            <span className="text-emerald-900 font-medium">Vēlies sūtīt bildi vai ziņu tieši meistaram?</span>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:text-emerald-900 underline shrink-0 ml-2"
            >
              <span>WhatsApp</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Chat Input */}
          <div className="p-3 bg-white border-t border-stone-200 shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ieraksti jautājumu Raivim par remontu vai velo..."
                className="flex-1 text-xs px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="p-2 bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-white rounded-lg transition-colors cursor-pointer"
                aria-label="Nosūtīt ziņu"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>

        </div>
      )}
    </>
  );
};

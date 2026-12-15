import { useState } from 'react';
import { FaWhatsapp, FaVideo, FaPhoneAlt, FaPaperPlane, FaExternalLinkAlt, FaInfoCircle } from 'react-icons/fa';
import { SiGooglemeet } from 'react-icons/si';
import './MessagesPage.css';

/* =====================================================================
 * CONFIGURATION DES CONTACTS
 * Le numéro WhatsApp sera fourni plus tard : renseignez-le ci-dessous au
 * format international SANS "+", espace ni "0" initial.
 * Exemple France : "33612345678"  (pour 06 12 34 56 78)
 * ===================================================================== */
const CONTACT = {
  whatsappNumber: '33688747412', // 06 88 74 74 12
  bookingUrl: 'https://calendly.com/coach-oswald/visio-30-minutes-coach-oswald', // Calendly : 30 min, lun-ven 14h-19h, Google Meet
  coachName: 'Coach Oswald',
};

/* Demandes de visio : 30 minutes, du lundi au vendredi entre 14h00 et 19h00 (heure de Paris) */
const VISIO_SLOTS = ['14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30'];
const VISIO_CHANNELS = ['Google Meet', 'Appel vidéo WhatsApp'];

/* Messages rapides pré-remplis */
const QUICK_MESSAGES = [
  'Bonjour Coach 👋, je souhaite des informations sur les programmes.',
  'Je souhaite une visio de 30 minutes.',
  "J'ai une question sur mon programme d'entraînement.",
  'Quels sont vos tarifs ?',
];

/* Réponses automatiques — ne jamais y annoncer de prix.
 * La première règle qui correspond est utilisée. */
const AUTO_REPLIES = [
  {
    test: /\b(prix|tarif|cout|combien(?! de (temps|seances|semaines|fois|minutes))|budget|paiement|payer|devis)/,
    reply: "Merci pour votre question. Le tarif est présenté par Coach Oswald en personne, pendant la visio de 30 minutes, après avoir compris votre besoin. Vous pouvez demander votre créneau juste au-dessus (lundi au vendredi, 14h00 - 19h00).",
  },
  {
    test: /\b(douleur|blessure|blesse|maladie|medecin|cardiaque|tension|operation|enceinte|grossesse)/,
    reply: "Merci de l'avoir signalé. Avant de reprendre une activité, demandez l'avis de votre médecin. Précisez ce point à Coach Oswald pendant la visio. En cas d'urgence, appelez le 15 ou le 112.",
  },
  {
    test: /\b(visio|rendez|rdv|appel|creneau|disponib|meet)/,
    reply: "Avec plaisir. La visio dure 30 minutes, du lundi au vendredi entre 14h00 et 19h00, sur Google Meet ou en appel vidéo WhatsApp. Choisissez votre créneau dans « Réserver ma visio » ci-dessus.",
  },
  {
    test: /\b(programme|offre|protocole|information|seance|semaine|duree)/,
    reply: "Trois formules, en direct à distance : 10 séances de 15 minutes en groupe, 13 semaines à raison de 15 minutes 5 fois par semaine, ou 26 semaines à raison de 30 minutes 3 fois par semaine. La visio permet de choisir le plus adapté.",
  },
  {
    test: /\b(horaire|heure|quand|matin|week)/,
    reply: "Les séances ont lieu du lundi au dimanche : départ de 6h30 à 13h30 pour les formules de 13 et 26 semaines, de 12h00 à 12h30 pour la formule 10 séances, qui est une séance de groupe (connexion 5 minutes avant chaque séance). Les visios d'information se prennent du lundi au vendredi entre 14h00 et 19h00.",
  },
  {
    test: /\b(materiel|equipement|salle|lieu|distance|domicile)/,
    reply: "Les séances se font en direct à distance, depuis le lieu de votre choix. Coach Oswald précise le matériel éventuel pendant la visio.",
  },
];
const DEFAULT_REPLY = "Merci pour votre message. Envoyez-le à Coach Oswald sur WhatsApp avec le bouton ci-dessous : il vous répondra personnellement.";

const getAutoReply = (text) => {
  const t = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return AUTO_REPLIES.find((r) => r.test.test(t))?.reply || DEFAULT_REPLY;
};

const toIsoDay = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* Fichier calendrier (.ics), heure de Paris convertie en UTC */
const parisToUtc = (day, time) => {
  const guess = new Date(`${day}T${time}:00Z`);
  const paris = new Date(guess.toLocaleString('en-US', { timeZone: 'Europe/Paris' }));
  const utc = new Date(guess.toLocaleString('en-US', { timeZone: 'UTC' }));
  return new Date(guess.getTime() - (paris - utc));
};
const icsDate = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');

const downloadIcs = (day, time, channel) => {
  const start = parisToUtc(day, time);
  const end = new Date(start.getTime() + 30 * 60000);
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Coach Oswald//Visio//FR', 'BEGIN:VEVENT',
    `UID:${Date.now()}@coach-oswald`, `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`, `DTEND:${icsDate(end)}`,
    'SUMMARY:Visio Coach Oswald (à confirmer)',
    `DESCRIPTION:${channel} - 30 minutes. Le lien vous sera envoyé à la confirmation.`,
    'STATUS:TENTATIVE', 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'visio-coach-oswald.ics'; a.click();
  URL.revokeObjectURL(url);
};

const buildWaLink = (number, text) =>
  `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

export default function MessagesPage() {
  const [message, setMessage] = useState('');
  const whatsappReady = Boolean(CONTACT.whatsappNumber);

  const openWhatsApp = (text) => {
    if (!whatsappReady) return;
    window.open(buildWaLink(CONTACT.whatsappNumber, text), '_blank', 'noopener');
  };

  const [exchange, setExchange] = useState([]);
  const [day, setDay] = useState('');
  const [slot, setSlot] = useState(VISIO_SLOTS[0]);
  const [channel, setChannel] = useState(VISIO_CHANNELS[0]);

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDay = toIsoDay(tomorrow);
  // Visios du lundi au vendredi uniquement
  const dayOk = day >= minDay && ![0, 6].includes(new Date(`${day}T12:00:00`).getDay());

  const ask = () => {
    const text = message.trim();
    if (!text) return;
    setExchange((x) => [...x, { text, reply: getAutoReply(text) }]);
    setMessage('');
  };

  const requestVisio = () => {
    const label = new Date(`${day}T12:00:00`).toLocaleDateString('fr-FR', {
      weekday: 'long', day: 'numeric', month: 'long',
    });
    openWhatsApp(
      `Bonjour Coach, je souhaite une visio de 30 minutes le ${label} à ${slot} (heure de Paris), via ${channel}. Merci de me confirmer et de m'envoyer le lien.`,
    );
  };

  return (
    <div className="messages-page">
      <div className="msg-intro">
        <h2>Restons en contact</h2>
        <p className="muted">
          Échangez avec {CONTACT.coachName} par message, appel ou visioconférence.
        </p>
      </div>

      {/* Canaux de contact */}
      <div className="channel-grid">
        {/* WhatsApp — Discussion */}
        <div className="channel-card whatsapp">
          <div className="channel-icon"><FaWhatsapp /></div>
          <h3>WhatsApp</h3>
          <p className="muted">Messagerie instantanée, photos et messages vocaux.</p>
          <button className="btn btn-wa" disabled={!whatsappReady} onClick={() => openWhatsApp('')}>
            <FaPaperPlane /> Démarrer la discussion
          </button>
          {!whatsappReady && <span className="config-note"><FaInfoCircle /> Numéro à venir</span>}
        </div>

        {/* WhatsApp — Appel / Visio */}
        <div className="channel-card call">
          <div className="channel-icon"><FaPhoneAlt /></div>
          <h3>Appel & Visio WhatsApp</h3>
          <p className="muted">Appel audio ou vidéo directement depuis WhatsApp.</p>
          <button className="btn btn-call" disabled={!whatsappReady} onClick={() => openWhatsApp('Bonjour Coach, êtes-vous disponible pour un appel ?')}>
            <FaPhoneAlt /> Demander un appel
          </button>
          {!whatsappReady && <span className="config-note"><FaInfoCircle /> Numéro à venir</span>}
        </div>

        {/* Visio 30 minutes */}
        <div className="channel-card meet">
          <div className="channel-icon"><SiGooglemeet /></div>
          <h3>Visio 30 minutes</h3>
          <p className="muted">Google Meet ou WhatsApp, du lundi au vendredi de 14h00 à 19h00.</p>
          <a className="btn btn-meet" href="#reserver-visio">
            <FaVideo /> Réserver ma visio
          </a>
        </div>
      </div>

      {/* Réservation de visio */}
      <div className="composer visio-box" id="reserver-visio">
        <h3>Réserver ma visio (30 min)</h3>
        {CONTACT.bookingUrl && (
          <>
            <a className="btn btn-meet" href={CONTACT.bookingUrl} target="_blank" rel="noopener noreferrer">
              <FaVideo /> Choisir mon créneau (visio Google Meet) <FaExternalLinkAlt className="ext" />
            </a>
            <p className="muted visio-or">Confirmation et lien envoyés par e-mail. Ou demandez un créneau par WhatsApp :</p>
          </>
        )}
        <div className="visio-fields">
          <label>Jour
            <input type="date" min={minDay} value={day} onChange={(e) => setDay(e.target.value)} />
          </label>
          <label>Heure (Paris)
            <select value={slot} onChange={(e) => setSlot(e.target.value)}>
              {VISIO_SLOTS.map((v) => <option key={v}>{v}</option>)}
            </select>
          </label>
          <label>Visio par
            <select value={channel} onChange={(e) => setChannel(e.target.value)}>
              {VISIO_CHANNELS.map((v) => <option key={v}>{v}</option>)}
            </select>
          </label>
        </div>
        <div className="composer-actions">
          <button className="btn btn-meet" disabled={!dayOk} onClick={() => downloadIcs(day, slot, channel)}>
            Ajouter à mon calendrier
          </button>
          <button className="btn btn-wa" disabled={!dayOk} onClick={requestVisio}>
            <FaWhatsapp /> Envoyer ma demande
          </button>
        </div>
      </div>

      {/* Messagerie avec réponses automatiques */}
      <div className="composer">
        <h3>Une question ?</h3>
        <div className="quick-msgs">
          {QUICK_MESSAGES.map((m) => (
            <button key={m} className="quick-chip" onClick={() => setMessage(m)}>
              {m}
            </button>
          ))}
        </div>
        <div className="exchange" aria-live="polite">
          {exchange.map((x, i) => (
            <div key={i} className="exchange-item">
              <p className="bubble me">{x.text}</p>
              <p className="bubble auto"><strong>Réponse automatique</strong>{x.reply}</p>
              <button className="quick-chip" onClick={() => openWhatsApp(x.text)}>
                <FaWhatsapp /> Envoyer à {CONTACT.coachName} sur WhatsApp
              </button>
            </div>
          ))}
        </div>
        <textarea
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Écrivez votre message…"
        />
        <div className="composer-actions">
          <button className="btn btn-wa" disabled={!message.trim()} onClick={ask}>
            <FaPaperPlane /> Envoyer
          </button>
        </div>
      </div>
    </div>
  );
}

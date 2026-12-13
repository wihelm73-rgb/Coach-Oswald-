import { useState } from 'react';
import {
  FaCalendarPlus, FaCalendarCheck, FaCalendarAlt, FaClock, FaVideo,
  FaWhatsapp, FaTimes, FaGoogle, FaDownload, FaBell, FaRegClock,
} from 'react-icons/fa';
import { supabase } from '../lib/supabase';
import { OFFRES, annulable, estPointee, decompte } from '../lib/offres';
import { useRdv } from '../lib/useRdv';
import './AgendaPage.css';

/* =====================================================================
 * CONFIGURATION AGENDA — À PERSONNALISER PAR LE COACH
 * ===================================================================== */
const WHATSAPP_NUMBER = '33688747412';
const COACH_NAME = 'Coach Oswald';

/* Mode unique : live distanciel */
const MODE_LABEL = 'Live distanciel';

const pad = (n) => String(n).padStart(2, '0');
const typeById = (id) => OFFRES[id] || OFFRES.impulsion;

/* Date/heure de début + fin (objets Date locaux) */
const rdvDates = (rdv) => {
  const start = new Date(`${rdv.date}T${rdv.time}:00`);
  const end = new Date(start.getTime() + typeById(rdv.type).duree * 60000);
  return { start, end };
};
const fmtICS = (d) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
const fmtFrDate = (d) =>
  d.toLocaleDateString('fr-FR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });


const STATUS = {
  demande: { label: 'Demandé', cls: 'st-demande' },
  confirme: { label: 'Confirmé', cls: 'st-confirme' },
  annule: { label: 'Annulé', cls: 'st-annule' },
};

export default function AgendaPage({ client }) {
  const { rdvs, recharger } = useRdv(client?.user_id);
  const offre = OFFRES[client?.offer] || OFFRES.impulsion;
  const todayStr = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({ date: todayStr, time: offre.creneaux[0], note: '' });
  const [erreur, setErreur] = useState('');
  const { total, faites, restantes } = decompte(client?.offer, rdvs);

  const addRdv = async (e) => {
    e.preventDefault();
    setErreur('');
    const { error } = await supabase.from('app_rdv')
      .insert({ user_id: client.user_id, date: form.date, time: form.time, note: form.note });
    if (error) return setErreur(error.message);
    setForm((f) => ({ ...f, note: '' }));
    recharger();
  };
  const annuler = async (id) => {
    setErreur('');
    const { error } = await supabase.from('app_rdv').update({ status: 'annule' }).eq('id', id);
    if (error) setErreur(error.message);
    recharger();
  };

  /* Tri chronologique + séparation à venir / passés */
  const now = new Date();
  const sorted = [...rdvs].sort((a, b) => rdvDates(a).start - rdvDates(b).start);
  const upcoming = sorted.filter((r) => rdvDates(r).end >= now && r.status !== 'annule');
  const others = sorted.filter((r) => rdvDates(r).end < now || r.status === 'annule').reverse();

  const buildTitle = (rdv) => `${typeById(rdv.type).label} — ${COACH_NAME}`;

  const googleLink = (rdv) => {
    const { start, end } = rdvDates(rdv);
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: buildTitle(rdv),
      dates: `${fmtICS(start)}/${fmtICS(end)}`,
      details: `Mode : ${MODE_LABEL}${rdv.note ? `\nNote : ${rdv.note}` : ''}`,
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  };

  const downloadICS = (rdv) => {
    const { start, end } = rdvDates(rdv);
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Coach Oswald//Agenda//FR', 'BEGIN:VEVENT',
      `UID:${rdv.id}@coach-oswald`, `DTSTAMP:${fmtICS(new Date())}`,
      `DTSTART:${fmtICS(start)}`, `DTEND:${fmtICS(end)}`,
      `SUMMARY:${buildTitle(rdv)}`,
      `DESCRIPTION:Mode ${MODE_LABEL}${rdv.note ? ' - ' + rdv.note : ''}`,
      'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:Rappel séance', 'END:VALARM',
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Rappel séance demain', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `rdv-coach-oswald-${rdv.date}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const confirmWhatsApp = (rdv) => {
    if (!WHATSAPP_NUMBER) return;
    const { start } = rdvDates(rdv);
    const text = `Bonjour ${COACH_NAME} 👋, je souhaite confirmer un rendez-vous : ${typeById(rdv.type).label}, le ${fmtFrDate(start)} à ${rdv.time} (${MODE_LABEL.toLowerCase()}).`;
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  return (
    <div className="agenda-page">
      <div className="agenda-intro">
        <h2>Agenda & rendez-vous</h2>
        <p className="muted">Gestion des rendez-vous, synchronisation des horaires et rappels automatisés.</p>
      </div>

      <div className="agenda-layout">
        {/* ---- Colonne gauche : demande de RDV ---- */}
        <section className="agenda-form-card">
          <h3><FaCalendarPlus /> Planifier une séance</h3>
          <p><strong>{offre.label}</strong></p>
          <p className="muted">{faites} pointée(s) sur {total} · {restantes} restante(s)</p>
          <form onSubmit={addRdv}>
            <div className="field-row">
              <label className="field">
                <span>Date</span>
                <input type="date" min={todayStr} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
              </label>
              <label className="field">
                <span>Horaire (Paris)</span>
                <select value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })}>
                  {offre.creneaux.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
            </div>
            <label className="field">
              <span>Note (optionnel)</span>
              <textarea rows={2} maxLength={500} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Objectif, contrainte horaire…" />
            </label>
            <button type="submit" className="btn-add" disabled={!client}><FaCalendarPlus /> Ajouter la séance</button>
            {erreur && <p role="alert">{erreur}</p>}
          </form>
          <p className="muted">
            <FaRegClock /> Du lundi au dimanche, {offre.horaires}. Une séance non annulée est pointée
            automatiquement 24 h après son horaire. Annulation possible jusqu'à 24 h avant.
          </p>
        </section>

        {/* ---- Colonne droite : liste des RDV ---- */}
        <section className="agenda-list">
          <div className="reminder-banner">
            <FaBell /> <span>Ajoutez vos rendez-vous à <strong>Google Agenda</strong> ou via le fichier{' '}
            <strong>.ics</strong> pour activer les <strong>rappels automatiques</strong> (1 jour et 1 h avant).</span>
          </div>

          <h3><FaCalendarCheck /> Rendez-vous à venir <span className="count">{upcoming.length}</span></h3>
          {upcoming.length === 0 ? (
            <p className="muted empty">Aucun rendez-vous à venir. Planifiez votre première séance.</p>
          ) : (
            upcoming.map((r) => (
              <RdvCard key={r.id} rdv={r} onCancel={annuler}
                google={googleLink} ics={downloadICS} whatsapp={confirmWhatsApp} waReady={!!WHATSAPP_NUMBER} />
            ))
          )}

          {others.length > 0 && (
            <>
              <h3 className="past-title"><FaCalendarAlt /> Historique & annulés</h3>
              {others.map((r) => (
                <RdvCard key={r.id} rdv={r} past onCancel={annuler}
                  google={googleLink} ics={downloadICS} whatsapp={confirmWhatsApp} waReady={!!WHATSAPP_NUMBER} />
              ))}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function RdvCard({ rdv, past, onCancel, google, ics, whatsapp, waReady }) {
  const { start } = rdvDates(rdv);
  const t = typeById(rdv.type);
  const st = STATUS[rdv.status];
  return (
    <div className={`rdv-card ${past ? 'past' : ''} ${rdv.status === 'annule' ? 'cancelled' : ''}`}>
      <div className="rdv-date-box">
        <span className="rdv-day">{start.toLocaleDateString('fr-FR', { day: '2-digit' })}</span>
        <span className="rdv-month">{start.toLocaleDateString('fr-FR', { month: 'short' })}</span>
      </div>
      <div className="rdv-info">
        <div className="rdv-top">
          <strong>{t.label}</strong>
          <span className={`status ${st.cls}`}>{estPointee(rdv) ? 'Pointée' : st.label}</span>
        </div>
        <div className="rdv-meta">
          <span><FaClock /> {rdv.time} · {t.duree} min</span>
          <span><FaVideo /> {MODE_LABEL}</span>
        </div>
        {rdv.note && <p className="rdv-note">📝 {rdv.note}</p>}
        <div className="rdv-actions">
          <a className="mini-btn" href={google(rdv)} target="_blank" rel="noopener noreferrer" title="Ajouter à Google Agenda">
            <FaGoogle /> Google
          </a>
          <button className="mini-btn" onClick={() => ics(rdv)} title="Télécharger .ics (Outlook, Apple…)">
            <FaDownload /> .ics
          </button>
          {waReady && (
            <button className="mini-btn wa" onClick={() => whatsapp(rdv)} title="Confirmer par WhatsApp">
              <FaWhatsapp /> Confirmer
            </button>
          )}
          {annulable(rdv) && (
            <button className="mini-btn ko" onClick={() => onCancel(rdv.id)}><FaTimes /> Annuler</button>
          )}
        </div>
      </div>
    </div>
  );
}

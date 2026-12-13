import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { OFFRES, decompte, estPointee } from '../lib/offres';
import { ProgramEditor } from './ProgramsPage';
import './ProgramsPage.css';

// Espace réservé au coach : comptes clients, blocage, programmes, séances et suivi.
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmt = (iso) => new Date(iso).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'medium', timeStyle: 'short' });

async function appeler(body) {
  const { data, error } = await supabase.functions.invoke('coach-admin', { body });
  if (!error) return data;
  const detail = await error.context?.json?.().catch(() => null);
  throw new Error(detail?.erreur || error.message);
}

export default function CoachPage() {
  const [clients, setClients] = useState([]);
  const [choisi, setChoisi] = useState(null);
  const [code, setCode] = useState(null);
  const [erreur, setErreur] = useState('');
  const [f, setF] = useState({ first_name: '', last_name: '', email: '', offer: 'impulsion' });
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data, error } = await supabase.from('app_clients').select('*').order('created_at', { ascending: false });
    if (error) return setErreur(error.message);
    setClients(data);
  }, []);
  useEffect(() => { charger(); }, [charger]);

  const nomDe = (c) => `${c.first_name || ''} ${c.last_name || ''}`.trim() || c.email;

  const creer = async (e) => {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    try {
      const r = await appeler({ action: 'creer', ...f });
      setCode({ email: f.email.trim().toLowerCase(), code: r.code });
      setF({ first_name: '', last_name: '', email: '', offer: 'impulsion' });
      await charger();
    } catch (x) { setErreur(x.message); }
    setEnvoi(false);
  };

  const modifier = async (c, champs) => {
    const { error } = await supabase.from('app_clients').update(champs).eq('user_id', c.user_id);
    if (error) setErreur(error.message);
    charger();
  };

  const nouveauCode = async (c) => {
    if (!window.confirm(`Remplacer le code de ${nomDe(c)} ?`)) return;
    try {
      const r = await appeler({ action: 'nouveau_code', user_id: c.user_id });
      setCode({ email: c.email, code: r.code });
    } catch (x) { setErreur(x.message); }
  };

  const client = clients.find((c) => c.user_id === choisi);

  return (
    <div className="programs-page">
      {erreur && <p role="alert">{erreur}</p>}
      {code && (
        <div className="program-card">
          <h3>Code à transmettre (affiché une seule fois)</h3>
          <p>{code.email}</p>
          <p style={{ fontSize: 24, letterSpacing: 3, userSelect: 'all' }}><strong>{code.code}</strong></p>
          <button className="btn" onClick={() => setCode(null)}>Je l'ai noté</button>
        </div>
      )}

      {!client && (
        <>
          <h2>Mes clients</h2>
          {clients.length === 0 && <p className="muted">Aucun client pour le moment.</p>}
          <div className="card-grid">
            {clients.map((c) => (
              <div key={c.user_id} className="program-card">
                <h3>{nomDe(c)}</h3>
                <p className="muted small">{OFFRES[c.offer].label}</p>
                <p>{c.blocked ? '⛔ Accès bloqué' : '✅ Accès actif'}</p>
                <button className="btn btn-primary" onClick={() => setChoisi(c.user_id)}>Ouvrir le dossier</button>
              </div>
            ))}
          </div>

          <h3 className="block-title">Nouveau client</h3>
          <form onSubmit={creer}>
            <div className="field"><label>Prénom</label><input value={f.first_name} onChange={(e) => setF({ ...f, first_name: e.target.value })} /></div>
            <div className="field"><label>Nom</label><input value={f.last_name} onChange={(e) => setF({ ...f, last_name: e.target.value })} /></div>
            <div className="field"><label>E-mail</label><input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
            <div className="field">
              <label>Formule</label>
              <select className="select" value={f.offer} onChange={(e) => setF({ ...f, offer: e.target.value })}>
                {Object.entries(OFFRES).map(([id, o]) => <option key={id} value={id}>{o.label}</option>)}
              </select>
            </div>
            <button type="submit" className="btn btn-primary" disabled={envoi}>{envoi ? 'Création…' : 'Créer le compte et son code'}</button>
          </form>
        </>
      )}

      {client && (
        <>
          <button className="btn" onClick={() => setChoisi(null)}>← Tous les clients</button>
          <h2>{nomDe(client)}</h2>
          <p className="muted">{client.email} · {OFFRES[client.offer].label}</p>
          <div className="row-gap" style={{ flexWrap: 'wrap' }}>
            <button className={`btn ${client.blocked ? 'btn-primary' : 'btn-danger'}`} onClick={() => modifier(client, { blocked: !client.blocked })}>
              {client.blocked ? "Débloquer l'accès" : 'Bloquer (non-paiement)'}
            </button>
            {OFFRES[client.offer].creation && (
              <button className="btn" onClick={() => modifier(client, { creation_unlocked: !client.creation_unlocked })}>
                {client.creation_unlocked ? 'Reverrouiller la création de programmes' : 'Débloquer la création de programmes (abonnement)'}
              </button>
            )}
            <button className="btn" onClick={() => nouveauCode(client)}>Nouveau code</button>
          </div>
          <Dossier key={client.user_id} client={client} onErreur={setErreur} />
        </>
      )}
    </div>
  );
}

function Dossier({ client, onErreur }) {
  const [programmes, setProgrammes] = useState([]);
  const [rdvs, setRdvs] = useState([]);
  const [donnees, setDonnees] = useState({});
  const [edition, setEdition] = useState(null);
  const id = client.user_id;

  const charger = useCallback(async () => {
    const [p, r, d] = await Promise.all([
      supabase.from('app_programs').select('*').eq('user_id', id).order('created_at', { ascending: false }),
      supabase.from('app_rdv').select('*').eq('user_id', id).order('start_at', { ascending: false }),
      supabase.from('app_data').select('key, value').eq('user_id', id),
    ]);
    setProgrammes(p.data || []);
    setRdvs(r.data || []);
    setDonnees(Object.fromEntries((d.data || []).map((l) => [l.key, l.value])));
  }, [id]);
  useEffect(() => { charger(); }, [charger]);

  const faire = async (requete) => {
    const { error } = await requete;
    if (error) onErreur(error.message);
    charger();
  };

  if (edition) {
    return (
      <ProgramEditor
        initial={edition}
        onCancel={() => setEdition(null)}
        onSave={(p) => {
          const ligne = { user_id: id, name: p.name, description: p.description, exercises: p.exercises };
          faire(p.enBase
            ? supabase.from('app_programs').update(ligne).eq('id', p.id)
            : supabase.from('app_programs').insert(ligne));
          setEdition(null);
        }}
      />
    );
  }

  const { total, faites } = decompte(client.offer, rdvs);
  const audit = donnees.audit && !donnees.audit.vide ? donnees.audit : null;
  const tests = Object.entries(donnees.tests || {}).filter(([, l]) => l?.length);

  return (
    <>
      <h3 className="block-title">Programmes attribués</h3>
      <button className="btn btn-primary" onClick={() => setEdition({ id: uid(), name: '', description: '', exercises: [] })}>Attribuer un programme</button>
      <ul className="mini-list">
        {programmes.map((p) => (
          <li key={p.id}>
            <span>{p.name} ({p.exercises.length} ex.)</span>
            <span className="row-gap">
              <button className="btn" onClick={() => setEdition({ ...p, enBase: true })}>Modifier</button>
              <button className="btn btn-danger" onClick={() => window.confirm('Retirer ce programme ?') && faire(supabase.from('app_programs').delete().eq('id', p.id))}>Retirer</button>
            </span>
          </li>
        ))}
      </ul>

      <h3 className="block-title">Séances ({faites} pointées sur {total})</h3>
      <ul className="mini-list">
        {rdvs.length === 0 && <li className="muted">Aucune séance planifiée.</li>}
        {rdvs.map((r) => (
          <li key={r.id}>
            <span>{fmt(r.start_at)} · {estPointee(r) ? 'pointée' : r.status === 'annule' ? 'annulée' : r.status === 'confirme' ? 'confirmée' : 'demandée'}{r.note ? ` · ${r.note}` : ''}</span>
            {r.status !== 'annule' && (
              <span className="row-gap">
                {r.status === 'demande' && <button className="btn" onClick={() => faire(supabase.from('app_rdv').update({ status: 'confirme' }).eq('id', r.id))}>Confirmer</button>}
                <button className="btn btn-danger" onClick={() => window.confirm('Annuler cette séance ? Elle ne sera pas décomptée.') && faire(supabase.from('app_rdv').update({ status: 'annule' }).eq('id', r.id))}>Annuler</button>
              </span>
            )}
          </li>
        ))}
      </ul>

      <h3 className="block-title">Audit</h3>
      {audit ? (
        <ul className="mini-list">
          <li><span>Identité</span><span>{audit.identite}</span></li>
          <li><span>Responsabilités</span><span>{audit.responsabilites}</span></li>
          <li><span>Objectifs</span><span>{(audit.objectifs || []).join(' ')}</span></li>
          <li><span>Pratique sportive</span><span>{audit.historiqueSport}</span></li>
          <li><span>Condition physique</span><span>{audit.conditionPhysique}/10</span></li>
        </ul>
      ) : <p className="muted">Pas encore rempli.</p>}

      <h3 className="block-title">Tests et entraînement</h3>
      <p className="muted">{(donnees.sessions || []).length} programme(s) réalisé(s) · {(donnees.programs || []).length} programme(s) créé(s) par le client</p>
      <ul className="mini-list">
        {tests.map(([nom, l]) => (
          <li key={nom}><span>{nom.replace(/_/g, ' ')}</span><span>{l[l.length - 1].value} ({l[l.length - 1].date})</span></li>
        ))}
      </ul>
    </>
  );
}

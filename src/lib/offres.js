// Règles des trois formules (les mêmes sont contrôlées par la base de données).
const demiHeures = Array.from({ length: 15 }, (_, i) => {
  const m = 6 * 60 + 30 + i * 30;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}); // 06:30 → 13:30

export const OFFRES = {
  impulsion: { label: '10 séances · 15 minutes', total: 10, duree: 15, creneaux: ['12:00', '12:15', '12:30'], horaires: 'séance de groupe de 12h00 à 12h30, connexion 5 minutes avant', creation: false },
  'elite-rituels': { label: '13 semaines · 15 minutes 5 fois / semaine', total: 65, duree: 15, creneaux: demiHeures, horaires: 'départ entre 6h30 et 13h30, connexion 5 minutes avant chaque séance', creation: true },
  'clarte-endurance': { label: '26 semaines · 30 minutes 3 fois / semaine', total: 78, duree: 30, creneaux: demiHeures, horaires: 'départ entre 6h30 et 13h30, connexion 5 minutes avant chaque séance', creation: true },
};

const H24 = 24 * 3600 * 1000;

/* Une séance non annulée est pointée 24 h après son horaire. */
export const estPointee = (r, maintenant = Date.now()) =>
  r.status !== 'annule' && new Date(r.start_at).getTime() + H24 <= maintenant;

export const annulable = (r, maintenant = Date.now()) =>
  r.status !== 'annule' && new Date(r.start_at).getTime() - maintenant >= H24;

export const decompte = (offre, rdvs) => {
  const total = OFFRES[offre]?.total ?? 0;
  const faites = Math.min(total, rdvs.filter((r) => r.type === offre && estPointee(r)).length);
  return { total, faites, restantes: total - faites };
};

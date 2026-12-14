import { useState } from 'react';
import { FaPrint, FaFileContract } from 'react-icons/fa';
import SignatureCgv from '../components/SignatureCgv';
import RetractationCgv from '../components/RetractationCgv';
import texteCgv from '../data/cgv.txt?raw';
import './CgvPage.css';

/* Texte des CGV/CGU : src/data/cgv.txt (un bloc par article, séparés par une ligne vide ;
 * la première ligne est le titre). Après modification : node scripts/generer-cgv-texte.mjs */
const DATE_MAJ = '14 décembre 2026';
const COACH_EMAIL = 'coach.oswald@yahoo.com';

const ARTICLES = texteCgv.trim().split('\n\n').map((bloc, i) => {
  const [title, ...lignes] = bloc.split('\n');
  return { id: `section-${i}`, title, lignes };
});

export default function CgvPage() {
  const [active, setActive] = useState(ARTICLES[0].id);

  const goTo = (id) => {
    setActive(id);
    document.getElementById(`cgv-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="cgv-page">
      <div className="cgv-layout">
        {/* Sommaire */}
        <aside className="cgv-toc">
          <h3><FaFileContract /> Sommaire</h3>
          <ul>
            {ARTICLES.map((a) => (
              <li key={a.id}>
                <button className={active === a.id ? 'active' : ''} onClick={() => goTo(a.id)}>
                  {a.title}
                </button>
              </li>
            ))}
            <li>
              <button className={active === 'signature' ? 'active' : ''} onClick={() => goTo('signature')}>
                Choix de l'offre et signature
              </button>
            </li>
            <li>
              <button className={active === 'renonciation' ? 'active' : ''} onClick={() => goTo('renonciation')}>
                Renoncer au contrat
              </button>
            </li>
          </ul>
          <button className="btn-print" onClick={() => window.print()}>
            <FaPrint /> Imprimer / PDF
          </button>
        </aside>

        {/* Contenu */}
        <main className="cgv-content">
          <header className="cgv-header">
            <h2>Conditions Générales de Vente et d'Utilisation</h2>
            <p className="cgv-date">Dernière mise à jour : {DATE_MAJ}</p>
            <p className="muted">
              Consultez nos conditions générales de vente et d'utilisation. En commandant une prestation, vous
              reconnaissez en avoir pris connaissance et les accepter sans réserve.
            </p>
          </header>

          {ARTICLES.map((a) => (
            <section key={a.id} id={`cgv-${a.id}`} className="cgv-article">
              <h3>{a.title}</h3>
              {a.lignes.map((ligne, i) => (
                <p key={i} className={ligne.includes(': à compléter (') ? 'todo-field' : undefined}>{ligne}</p>
              ))}
            </section>
          ))}

          <SignatureCgv version={DATE_MAJ} />
          <RetractationCgv coachEmail={COACH_EMAIL} />

          <footer className="cgv-footer">
            <p>© {new Date().getFullYear()} Coach Oswald — Tous droits réservés.</p>
          </footer>
        </main>
      </div>
    </div>
  );
}

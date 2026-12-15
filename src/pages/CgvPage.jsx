import { useState } from 'react';
import { FaPrint, FaExclamationTriangle, FaFileContract } from 'react-icons/fa';
import SignatureCgv from '../components/SignatureCgv';
import RetractationCgv from '../components/RetractationCgv';
import './CgvPage.css';

/* =====================================================================
 * INFORMATIONS LÉGALES — À COMPLÉTER PAR LE COACH
 * Remplacez les valeurs « À compléter » par les informations réelles.
 * ===================================================================== */
const LEGAL = {
  raisonSociale: 'Coach Oswald',
  statut: 'Entrepreneur individuel — micro-entrepreneur (profession libérale), code NAF 8559B (Autres enseignements)',
  siret: '788 820 595 00023',
  adresse: '3 route du Vignolet, 79500 Marcille',
  email: 'coach.oswald@yahoo.com',
  telephone: '06 88 74 74 12',
  assurance: 'AXA — contrat RC Pro n° 0000011180888904',
  dateMaj: '13 décembre 2026',
  // Obligatoire pour les clients particuliers (nom, adresse postale, site) : à remplir après adhésion.
  mediateur: 'À compléter : médiateur de la consommation (nom, adresse postale, site internet)',
};

const isTodo = (v) => typeof v === 'string' && v.toLowerCase().startsWith('à compléter');
const Val = ({ children }) =>
  isTodo(children) ? <span className="todo-field">{children}</span> : <strong>{children}</strong>;

/* Articles : id (ancre) + titre + contenu */
const ARTICLES = [
  {
    id: 'mentions',
    title: 'Mentions légales',
    content: (
      <>
        <p>Le présent site et les prestations de coaching sont édités et fournis par :</p>
        <ul className="legal-list">
          <li>Nom commercial : <Val>{LEGAL.raisonSociale}</Val></li>
          <li>Exploitant et directeur de la publication : <strong>Oswald Amah, entrepreneur individuel (EI)</strong></li>
          <li>Statut juridique : <Val>{LEGAL.statut}</Val></li>
          <li>SIRET : <Val>{LEGAL.siret}</Val></li>
          <li>Adresse : <Val>{LEGAL.adresse}</Val></li>
          <li>E-mail : <Val>{LEGAL.email}</Val></li>
          <li>Téléphone : <Val>{LEGAL.telephone}</Val></li>
          <li>Assurance responsabilité civile professionnelle : <Val>{LEGAL.assurance}</Val></li>
          <li>Hébergeur : <strong>OVH SAS, 2 rue Kellermann, 59100 Roubaix, France — téléphone 1007</strong></li>
        </ul>
        <p>Ci-après désigné « le Coach » ou « le Prestataire ».</p>
      </>
    ),
  },
  {
    id: 'objet',
    title: 'Article 1 — Objet',
    content: (
      <p>
        Les présentes Conditions Générales de Vente et d'Utilisation (ci-après « CGV/CGU ») régissent la vente
        des prestations de coaching sportif et de remise en forme proposées par le Coach, ainsi que l'utilisation
        de l'application. Toute commande d'une prestation implique l'acceptation pleine et entière des présentes
        CGV/CGU par le client (ci-après « le Client »).
      </p>
    ),
  },
  {
    id: 'offres',
    title: 'Article 2 — Offres et tarifs',
    content: (
      <>
        <p>
          Les prestations, en direct à distance, sont décrites dans la rubrique « Offres » de l'application :
        </p>
        <ul className="legal-list">
          <li><strong>Protocole Impulsion</strong> : 10 séances de 15 minutes, en groupe, de 12h00 à 12h30, avec connexion 5 minutes avant chaque séance.</li>
          <li><strong>Protocole Élite Rituels</strong> : 13 semaines, 5 séances de 15 minutes par semaine, facturé en trois échéances mensuelles.</li>
          <li><strong>Protocole Clarté & Endurance</strong> : 26 semaines, 3 séances de 30 minutes par semaine.</li>
        </ul>
        <p>
          Les prix sont indiqués en euros. Avant toute commande, le Client reçoit par e-mail une proposition de
          tarifs (prix total et échéancier) qu'il date et signe. Après son accord, une facture lui est adressée :
          il y porte la mention « Bon pour accord », la date et sa signature. Les prestations sont facturées au
          tarif de la proposition signée.
        </p>
      </>
    ),
  },
  {
    id: 'commande',
    title: 'Article 3 — Commande et inscription',
    content: (
      <>
        <p>
          La commande est confirmée après validation par le Client de l'offre choisie et, le cas échéant, du
          paiement correspondant. Les informations utiles (offre, tarifs, déroulement, rétractation) sont présentées au Client lors de la visioconférence d'information, puis reprises par écrit dans la proposition de tarifs envoyée par e-mail. La commande se déroule ainsi : proposition de tarifs signée, validation en ligne, puis facture signée « Bon pour accord ». La validation en ligne suit ces étapes, en français : choix de l'offre et
          saisie des informations, acceptation des conditions, signature personnelle, récapitulatif (où le
          Client peut corriger toute erreur), puis validation. Un accusé de réception portant une référence est
          affiché et le Client peut enregistrer son exemplaire, que le Coach lui confirme par e-mail. Le Coach archive cet exemplaire pendant dix ans
          lorsque le contrat atteint 120 € ; le Client peut y accéder sur simple demande. Le Client garantit l'exactitude des informations communiquées lors de son
          inscription. Le Coach se réserve le droit de refuser une demande pour motif légitime.
        </p>
        <p>
          Une visio d'information de 30 minutes peut être réservée en ligne (service Calendly) ou demandée par
          WhatsApp. Elle se tient sur Google Meet ou en appel vidéo WhatsApp. La confirmation d'une
          réservation en ligne et le lien de connexion sont envoyés par e-mail. La réservation de cette visio
          ne constitue pas une commande et n'emporte aucune obligation d'achat.
        </p>
      </>
    ),
  },
  {
    id: 'paiement',
    title: 'Article 4 — Modalités de paiement',
    content: (
      <>
        <p>
          Le règlement s'effectue par un lien sécurisé du Crédit Agricole. Sauf mention contraire, les
          prestations sont payables d'avance ; en cas d'échéances mensuelles, chacune est payable au début de
          la période concernée. La facture est transmise directement au Client par voie
          sécurisée, et le Client la retourne datée et signée avec la mention « Bon pour accord ».
        </p>
        <p>
          <strong>Confidentialité des paiements.</strong> Pour des raisons de sécurité et de protection des
          données (RGPD), les informations de paiement restent confidentielles dans l'application du Crédit
          Agricole. Elles ne figurent pas sur l'application de suivi.
        </p>
      </>
    ),
  },
  {
    id: 'retractation',
    title: 'Article 5 — Droit de rétractation',
    content: (
      <>
        <p>
          Conformément aux articles L.221-18 et suivants du Code de la consommation, le Client particulier
          dispose d'un délai de quatorze (14) jours à compter de la conclusion du contrat pour exercer son droit
          de rétractation, sans avoir à se justifier.
        </p>
        <p>
          Lorsque la prestation est pleinement exécutée avant la fin du délai avec l'accord exprès du Client,
          ou lorsqu'il s'agit de séances à date convenue, le droit de rétractation peut ne pas s'appliquer dans
          les conditions prévues par la loi.
        </p>
        <p>
          Pour un contrat conclu en ligne, le Client peut se rétracter gratuitement avec le bouton « Renoncer
          au contrat ici » situé en bas de cette page. Il peut aussi envoyer une déclaration claire par e-mail ou par courrier aux
          coordonnées des mentions légales. Il peut utiliser ce modèle : « À l'attention de Coach Oswald
          (Oswald Amah, EI), {LEGAL.adresse}, {LEGAL.email} : je vous notifie ma rétractation du contrat
          portant sur la prestation suivante : … — commandée le : … — nom du Client : … — adresse : … —
          signature (si envoi sur papier) — date : … ».
        </p>
      </>
    ),
  },
  {
    id: 'seances',
    title: 'Article 6 — Déroulement, annulation et report des séances',
    content: (
      <>
        <p>
          Les séances se déroulent en direct à distance et sont planifiées d'un commun accord. Toute annulation ou report par le Client doit être
          signalé au moins <strong>24 heures</strong> à l'avance. Passé ce délai, la séance pourra être
          considérée comme due.
        </p>
        <p>
          <strong>Horaires.</strong> Les séances débutent entre 6h30 et 13h30 pour les formules de 13 et
          26 semaines, et entre 12h00 et 12h30 pour la formule de 10 séances (séances de groupe, connexion 5 minutes avant chaque séance), du lundi au dimanche.
        </p>
        <p>
          <strong>Décompte des séances.</strong> Une séance planifiée et non annulée est décomptée
          automatiquement 24 heures après son horaire. Le Client peut l'annuler dans l'application jusqu'à
          24 heures avant ; au-delà, il contacte le Coach.
        </p>
        <p>
          <strong>Défaut de paiement.</strong> En cas d'échéance impayée, le Coach peut suspendre l'accès aux
          espaces personnels de l'application et les séances, après en avoir informé le Client, jusqu'au
          règlement.
        </p>
        <p>
          En cas d'empêchement du Coach, la séance sera reportée à une date convenue ensemble, sans frais pour
          le Client.
        </p>
      </>
    ),
  },
  {
    id: 'sante',
    title: 'Article 7 — Santé et aptitude physique',
    content: (
      <>
        <p>
          Le Client déclare être apte à la pratique d'une activité physique. Il lui appartient de consulter un
          médecin et, si nécessaire, de fournir un <strong>certificat médical de non contre-indication</strong>{' '}
          à la pratique sportive.
        </p>
        <p>
          Le Client s'engage à informer le Coach de tout problème de santé, blessure ou limitation susceptible
          d'affecter la pratique. Le Coach n'est pas un professionnel de santé et ses conseils ne se substituent
          en aucun cas à un avis médical.
        </p>
      </>
    ),
  },
  {
    id: 'obligations-client',
    title: 'Article 8 — Obligations du Client',
    content: (
      <p>
        Le Client s'engage à suivre les consignes de sécurité, à utiliser un matériel adapté, à se présenter
        dans des conditions permettant la pratique (échauffement, hydratation, tenue appropriée) et à adopter
        un comportement respectueux. Le Client reste responsable de l'exécution des exercices en dehors des
        séances encadrées.
      </p>
    ),
  },
  {
    id: 'obligations-coach',
    title: 'Article 9 — Obligations du Coach',
    content: (
      <p>
        Le Coach s'engage à fournir des prestations conformes aux règles de l'art, à adapter l'accompagnement
        aux objectifs et capacités du Client, et à assurer un suivi personnalisé. Le Coach est tenu à une
        obligation de moyens et non de résultat.
      </p>
    ),
  },
  {
    id: 'responsabilite',
    title: 'Article 10 — Responsabilité',
    content: (
      <p>
        La responsabilité du Coach ne saurait être engagée en cas de non-respect des consignes par le Client,
        de fausse déclaration relative à son état de santé, ou de pratique inadaptée en dehors des séances
        encadrées. Le Coach ne peut être tenu responsable des dommages résultant d'un cas de force majeure.
      </p>
    ),
  },
  {
    id: 'donnees',
    title: 'Article 11 — Données personnelles (RGPD)',
    content: (
      <>
        <p>
          Le responsable du traitement est le Coach. Les données collectées (identité, coordonnées,
          entreprise, fonction, objet du rendez-vous, échanges, suivi des prestations et règlements) servent à
          organiser les rendez-vous, à gérer la relation contractuelle et le suivi des prestations, et à
          remplir les obligations comptables. Elles reposent sur les mesures précontractuelles et le contrat,
          sur les obligations légales et, pour la prospection professionnelle, sur l'intérêt légitime du Coach.
        </p>
        <p>
          Pour les clients disposant d'un compte, les rendez-vous, programmes, résultats de tests, suivi des
          séances et réponses à l'audit sont enregistrés dans l'application et conservés aussi sur l'appareil
          du Client. Les réponses de l'audit sur les douleurs et le stress, ainsi que les notes de séance,
          restent uniquement sur l'appareil.
        </p>
        <p>
          Elles ne sont ni vendues ni cédées. Elles sont accessibles au Coach et, pour les seuls besoins du
          service, à ses prestataires techniques : Calendly (réservation), Google (agenda et visio), WhatsApp
          (messagerie), Supabase (base de données, région de Paris), et OVH (hébergement du site). Certains
          peuvent traiter des données hors de l'Union européenne, avec les garanties prévues par le RGPD.
        </p>
        <p>
          Les données des prospects sont conservées 3 ans au plus à compter du dernier contact, celles des
          clients pendant la relation contractuelle puis 3 ans, les contrats conclus en ligne d'au moins 120 € et les pièces comptables 10 ans.
        </p>
        <p>
          Conformément au Règlement Général sur la Protection des Données (RGPD) et à la loi « Informatique et
          Libertés », toute personne concernée dispose d'un droit d'accès, de rectification, d'effacement, de
          limitation, de portabilité et d'opposition, qu'elle peut exercer en contactant le Coach à l'adresse{' '}
          <Val>{LEGAL.email}</Val>. Elle peut aussi adresser une réclamation à la CNIL (www.cnil.fr).
        </p>
        <p>
          <strong>Confidentialité des paiements.</strong> Pour des raisons de sécurité et de protection des
          données (RGPD), les informations de paiement restent confidentielles dans l'application du Crédit
          Agricole. Elles ne figurent pas sur l'application de suivi.
        </p>
      </>
    ),
  },
  {
    id: 'propriete',
    title: 'Article 12 — Propriété intellectuelle',
    content: (
      <p>
        Les programmes, contenus, supports et documents fournis par le Coach sont protégés et demeurent sa
        propriété exclusive. Ils sont destinés à un usage strictement personnel du Client et ne peuvent être
        reproduits, diffusés ou revendus sans autorisation écrite préalable.
      </p>
    ),
  },
  {
    id: 'reclamation',
    title: 'Article 13 — Réclamation et médiation',
    content: (
      <p>
        Toute réclamation peut être adressée au Coach à l'adresse <Val>{LEGAL.email}</Val>. Conformément à la
        réglementation, le Client consommateur peut recourir gratuitement à un médiateur de la consommation en
        vue de la résolution amiable d'un éventuel litige. Médiateur désigné : <Val>{LEGAL.mediateur}</Val>.
      </p>
    ),
  },
  {
    id: 'droit',
    title: 'Article 14 — Droit applicable et juridiction',
    content: (
      <p>
        Les présentes CGV/CGU sont soumises au droit français. À défaut de résolution amiable, tout litige
        relève de la compétence des tribunaux français compétents.
      </p>
    ),
  },
];

export default function CgvPage() {
  const [active, setActive] = useState(ARTICLES[0].id);

  const goTo = (id) => {
    setActive(id);
    document.getElementById(`cgv-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="cgv-page">
      <div className="cgv-warning">
        <FaExclamationTriangle />
        <span>
          Modèle type pour le coaching sportif. À faire valider par un professionnel du droit et à compléter
          avec vos informations légales avant publication.
        </span>
      </div>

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
            <p className="cgv-date">Dernière mise à jour : {LEGAL.dateMaj}</p>
            <p className="muted">
              Consultez nos conditions générales de vente et d'utilisation. En commandant une prestation, vous
              reconnaissez en avoir pris connaissance et les accepter sans réserve.
            </p>
          </header>

          {ARTICLES.map((a) => (
            <section key={a.id} id={`cgv-${a.id}`} className="cgv-article">
              <h3>{a.title}</h3>
              {a.content}
            </section>
          ))}

          <SignatureCgv version={LEGAL.dateMaj} />
          <RetractationCgv coachEmail={LEGAL.email} />

          <footer className="cgv-footer">
            <p>© {new Date().getFullYear()} {LEGAL.raisonSociale} — Tous droits réservés.</p>
          </footer>
        </main>
      </div>
    </div>
  );
}

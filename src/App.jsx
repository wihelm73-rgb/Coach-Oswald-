import { useState, useEffect } from 'react';
import { FaBars, FaTimes } from 'react-icons/fa';
import Sidebar from './components/Sidebar';
import LoginModal from './components/LoginModal';
import AuthGate from './components/AuthGate';
import HomePage from './pages/HomePage';
import AuditPage from './pages/AuditPage';
import DashboardPage from './pages/DashboardPage';
import ProgramsPage from './pages/ProgramsPage';
import MessagesPage from './pages/MessagesPage';
import TestsPage from './pages/TestsPage';
import AgendaPage from './pages/AgendaPage';
import TutosPage from './pages/TutosPage';
import CgvPage from './pages/CgvPage';
import OffersPage from './pages/OffersPage';
import BillingPage from './pages/BillingPage';
import AccountPage from './pages/AccountPage';
import CoachPage from './pages/CoachPage';
import { useAuth } from './lib/useAuth';
import { PROTECTED_PAGES } from './constants/protectedPages';
import './index.css';

export default function App() {
  const [activePage, setActivePage] = useState('home');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [preselectedProtocol, setPreselectedProtocol] = useState(null);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const { pret, user, client, isCoach, isLoggedIn, login, logout, rafraichir } = useAuth();

  // Un blocage ou un déblocage prend effet dès le changement de page.
  useEffect(() => { rafraichir(); }, [activePage, rafraichir]);

  const handleSetActivePage = (page) => {
    setActivePage(page);
    setIsMenuOpen(false);
  };

  const goToAudit = (protocolId) => {
    setPreselectedProtocol(protocolId);
    handleSetActivePage('audit');
  };

  const renderPage = () => {
    if (PROTECTED_PAGES.includes(activePage) && !isLoggedIn) {
      return <AuthGate title={getHeaderTitle()} onLoginClick={() => setIsLoginOpen(true)} />;
    }
    if (!pret) return <div className="page-content"><p>Chargement…</p></div>;
    if (PROTECTED_PAGES.includes(activePage) && !isCoach && (!client || client.blocked)) {
      return (
        <div className="page-content auth-gate">
          <div className="coming-soon-container">
            <h2>{client ? 'Accès suspendu' : 'Compte non activé'}</h2>
            <p className="coming-soon-text">
              {client ? 'Un règlement est en attente. Contactez Coach Oswald pour rétablir votre accès.' : 'Contactez Coach Oswald pour activer votre compte.'}
            </p>
            <button className="cta-button" onClick={() => handleSetActivePage('messages')}>Contacter Coach Oswald</button>
          </div>
        </div>
      );
    }

    switch (activePage) {
      case 'home':
        return <HomePage onStart={() => handleSetActivePage('offers')} />;
      case 'audit':
        return <AuditPage preselectedProtocol={preselectedProtocol} />;
      case 'dashboard':
        return <DashboardPage client={client} />;
      case 'programs':
        return <ProgramsPage client={client} />;
      case 'messages':
        return <MessagesPage />;
      case 'tests':
        return <TestsPage />;
      case 'agenda':
        return <AgendaPage client={client} />;
      case 'tutos':
        return <TutosPage />;
      case 'cgv':
        return <CgvPage />;
      case 'offers':
        return <OffersPage onSelectProtocol={goToAudit} />;
      case 'billing':
        return <BillingPage client={client} />;
      case 'coach':
        return isCoach ? <CoachPage /> : <HomePage />;
      case 'account':
        return <AccountPage loginEmail={user?.email} />;
      default:
        return <HomePage onStart={() => handleSetActivePage('offers')} />;
    }
  };

  const getHeaderTitle = () => {
    const titles = {
      home: 'COACH OSWALD',
      audit: 'Audit de Positionnement',
      dashboard: 'Tableaux de Bord',
      programs: 'Programmes',
      messages: 'Messagerie',
      tests: 'Tests Physiques',
      agenda: 'Agenda & RDV',
      tutos: 'Tutos vidéo',
      cgv: 'CGV/S',
      offers: 'Offres',
      billing: 'Facturation',
      account: 'Mon compte',
      coach: 'Espace coach',
    };
    return titles[activePage] || 'COACH OSWALD';
  };

  return (
    <div className="app-container">
      {isMenuOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setIsMenuOpen(false)}
          aria-hidden="true"
        />
      )}
      <Sidebar
        activePage={activePage}
        setActivePage={handleSetActivePage}
        isOpen={isMenuOpen}
        isLoggedIn={isLoggedIn}
        isCoach={isCoach}
        userEmail={user?.email}
        onOpenLogin={() => setIsLoginOpen(true)}
        onLogout={logout}
      />
      <div className="main-content">
        <header className="header">
          <button
            className="menu-toggle"
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-label="Ouvrir le menu"
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? <FaTimes /> : <FaBars />}
          </button>
          <h1>{getHeaderTitle()}</h1>
        </header>
        <div key={`${user?.id || 'anonyme'}-${pret}`} style={{ display: 'contents' }}>{renderPage()}</div>
      </div>
      {isLoginOpen && (
        <LoginModal onClose={() => setIsLoginOpen(false)} onLogin={login} />
      )}
    </div>
  );
}

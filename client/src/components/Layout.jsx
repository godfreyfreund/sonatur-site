import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useFetch } from '../api.js';
import Icon from './icons.jsx';

const NAV = [
  { label: 'Accueil', to: '/' },
  {
    label: 'À propos',
    children: [
      { label: 'Présentation', to: '/presentation' },
      { label: 'Mot du DG', to: '/mot-du-dg' },
      { label: 'Politique qualité', to: '/qualite' },
      { label: 'Politique RSE', to: '/politique-rse' },
    ],
  },
  {
    label: 'Nos produits',
    children: [
      { label: 'Tous nos produits', to: '/produits' },
      { label: 'Parcelles viabilisées', to: '/parcelles-viabilisees' },
      { label: 'Maisons & Résidences', to: '/maisons-residences' },
      { label: 'Plateaux résidentiels', to: '/plateaux-residentiels' },
      { label: 'Plateaux de bureaux', to: '/plateaux-de-bureaux' },
    ],
  },
  {
    label: 'Projets',
    children: [
      { label: 'Réalisations', to: '/realisations' },
      { label: 'Projets en cours', to: '/projets-en-cours' },
      { label: 'Projets à venir', to: '/projets-a-venir' },
      { label: 'Réserves foncières', to: '/reserves-foncieres' },
    ],
  },
  { label: 'Actualités', to: '/actualites' },
  {
    label: 'Services en ligne',
    children: [
      { label: 'Souscrire à un produit', to: '/services/souscription' },
      { label: 'Suivre un titre de propriété', to: '/services/suivi-des-titres-de-propriete' },
      { label: 'Demander un solde', to: '/services/demander-un-solde' },
      { label: "Demande d'identification de parcelle", to: '/services/demande-didentification-de-parcelle' },
      { label: "Demande d'attestation provisoire", to: '/services/demande-dattestation-provisoire' },
      { label: 'Réclamations', to: '/services/reclamations' },
    ],
  },
  { label: 'Galeries', to: '/galeries' },
  {
    label: 'Offres',
    children: [
      { label: 'Offres de stage', to: '/offres/offres-de-stage' },
      { label: "Appels d'offres", to: '/offres/appels-doffres' },
      { label: 'Plan de passation de marché', to: '/offres/plan-de-passation-de-marche' },
      { label: 'Cahiers de charges', to: '/offres/cahier-de-charge' },
    ],
  },
  { label: 'Contact', to: '/contact' },
];

const DEFAULT_SETTINGS = {
  site: {},
  contact: {},
  socials: {},
  hero: { slides: [] },
  stats: [],
};

function Brand({ settings }) {
  const site = settings?.site || {};
  return (
    <Link to="/" className="brand" aria-label="SONATUR — Accueil">
      <img src={site.logoUrl || '/uploads/seed/logo-sonatur.png'} alt="Logo SONATUR" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
      <span className="brand-text">
        <strong>{site.name || 'SONATUR'}</strong>
        <span>{site.fullName || "Société Nationale d'Aménagement des Terrains Urbains"}</span>
      </span>
    </Link>
  );
}

export default function Layout() {
  const { data: fetched } = useFetch('/api/settings');
  const settings = fetched || DEFAULT_SETTINGS;
  const contact = settings.contact || {};
  const socials = settings.socials || {};
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState(null);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    setOpenGroup(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  const whatsapp = (contact.whatsapp || '').replace(/[^0-9]/g, '');

  return (
    <>
      <div className="topbar">
        <div className="container topbar-inner">
          <div className="topbar-left">
            <a className="topbar-item" href={contact.mapUrl || '#'} target="_blank" rel="noreferrer"><Icon name="map-pin" size={15} /> {contact.address || 'Ouagadougou, Burkina Faso'}</a>
            <span className="topbar-item hide-sm"><Icon name="clock" size={15} /> {contact.hours || 'Lundi au vendredi : 08h00 - 16h00'}</span>
          </div>
          <div className="topbar-right">
            <a className="topbar-item" href={`mailto:${contact.email || 'sonatur@sonatur.bf'}`}><Icon name="mail" size={15} /> {contact.email || 'sonatur@sonatur.bf'}</a>
            <span className="topbar-socials">
              {socials.facebook && <a href={socials.facebook} target="_blank" rel="noreferrer" aria-label="Facebook"><Icon name="facebook" size={13} /></a>}
              {socials.youtube && <a href={socials.youtube} target="_blank" rel="noreferrer" aria-label="YouTube"><Icon name="youtube" size={13} /></a>}
              {socials.x && <a href={socials.x} target="_blank" rel="noreferrer" aria-label="X"><Icon name="x" size={13} /></a>}
            </span>
          </div>
        </div>
      </div>

      <header className="header">
        <div className="container header-inner">
          <Brand settings={settings} />
          <nav className="nav" aria-label="Navigation principale">
            <ul className="nav-list">
              {NAV.map((item) => (
                <li key={item.label} className="nav-item">
                  {item.children ? (
                    <>
                      <span className="nav-link" tabIndex={0}>
                        {item.label} <span className="caret"><Icon name="chevron-down" size={14} /></span>
                      </span>
                      <div className="dropdown">
                        {item.children.map((c) => (
                          <Link key={c.to} to={c.to}>{c.label}</Link>
                        ))}
                      </div>
                    </>
                  ) : (
                    <NavLink to={item.to} end={item.to === '/'} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                      {item.label}
                    </NavLink>
                  )}
                </li>
              ))}
            </ul>
          </nav>
          <div className="header-cta">
            <Link to="/services/souscription" className="btn btn-primary btn-sm">Souscrire en ligne</Link>
            <button className="burger" type="button" aria-label="Ouvrir le menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen((v) => !v)}>
              <Icon name={mobileOpen ? 'x' : 'menu'} size={22} />
            </button>
          </div>
        </div>
        <nav className={`mobile-nav${mobileOpen ? ' open' : ''}`} aria-label="Navigation mobile">
          <div className="container">
            {NAV.map((item) => (
              <div className="mobile-group" key={item.label}>
                {item.children ? (
                  <>
                    <span>{item.label}</span>
                    {item.children.map((c) => (
                      <Link key={c.to} to={c.to}>{c.label}</Link>
                    ))}
                  </>
                ) : (
                  <Link to={item.to} style={{ fontWeight: 700 }}>{item.label}</Link>
                )}
              </div>
            ))}
            <div style={{ marginTop: 14 }}>
              <Link to="/services/souscription" className="btn btn-primary btn-block">Souscrire en ligne</Link>
            </div>
          </div>
        </nav>
      </header>

      <main>
        <Outlet context={{ settings }} />
      </main>

      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <Brand settings={settings} />
              <p className="footer-brand-desc">
                {settings.site?.description || "Société d'État créée en 1997, la SONATUR acquiert, aménage et commercialise des parcelles viabilisées et développe des projets immobiliers structurants au Burkina Faso."}
              </p>
              <div className="footer-socials">
                {socials.facebook && <a href={socials.facebook} target="_blank" rel="noreferrer" aria-label="Facebook"><Icon name="facebook" size={16} /></a>}
                {socials.youtube && <a href={socials.youtube} target="_blank" rel="noreferrer" aria-label="YouTube"><Icon name="youtube" size={16} /></a>}
                {socials.x && <a href={socials.x} target="_blank" rel="noreferrer" aria-label="X"><Icon name="x" size={16} /></a>}
              </div>
            </div>
            <div>
              <h4>Liens rapides</h4>
              <ul>
                <li><Link to="/presentation">Présentation</Link></li>
                <li><Link to="/realisations">Réalisations</Link></li>
                <li><Link to="/projets-en-cours">Projets en cours</Link></li>
                <li><Link to="/actualites">Actualités</Link></li>
                <li><Link to="/galeries">Galeries</Link></li>
                <li><Link to="/offres/offres-de-stage">Offres de stage</Link></li>
              </ul>
            </div>
            <div>
              <h4>Services en ligne</h4>
              <ul>
                <li><Link to="/services/souscription">Souscrire à un produit</Link></li>
                <li><Link to="/services/suivi-des-titres-de-propriete">Suivre un titre de propriété</Link></li>
                <li><Link to="/services/demander-un-solde">Demander un solde</Link></li>
                <li><Link to="/services/demande-didentification-de-parcelle">Identification de parcelle</Link></li>
                <li><Link to="/services/demande-dattestation-provisoire">Attestation provisoire</Link></li>
                <li><Link to="/services/reclamations">Faire une réclamation</Link></li>
              </ul>
            </div>
            <div>
              <h4>Nous contacter</h4>
              <ul className="footer-contact">
                <li><span className="fi"><Icon name="map-pin" size={16} /></span> <span>{contact.address || '9F4M+X6Q, Av. Kwame Nkrumah, Koulouba, Ouagadougou'}</span></li>
                <li><span className="fi"><Icon name="phone" size={16} /></span> <span><a href={`tel:${(contact.phoneMain || '').replace(/\s/g, '')}`}>{contact.phoneMain || '+226 25 30 17 73'}</a> / <a href={`tel:${(contact.phoneAlt || '').replace(/\s/g, '')}`}>{contact.phoneAlt || '+226 25 30 17 74'}</a></span></li>
                <li><span className="fi"><Icon name="message-circle" size={16} /></span> <span>WhatsApp / Commercial : <a href={`https://wa.me/${whatsapp || '22670702740'}`} target="_blank" rel="noreferrer">{contact.phoneCommercial || '+226 70 70 27 40'}</a></span></li>
                <li><span className="fi"><Icon name="phone-call" size={16} /></span> <span>Numéro vert : <strong>{contact.tollFree || '80 00 13 84'}</strong></span></li>
                <li><span className="fi"><Icon name="mail" size={16} /></span> <span><a href={`mailto:${contact.email || 'sonatur@sonatur.bf'}`}>{contact.email || 'sonatur@sonatur.bf'}</a></span></li>
                <li><span className="fi"><Icon name="clock" size={16} /></span> <span>{contact.hours || 'Lundi au vendredi : 08h00 - 16h00'}</span></li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} SONATUR — {settings.site?.fullName || "Société Nationale d'Aménagement des Terrains Urbains"}. Tous droits réservés.</span>
            <span>{settings.site?.baseline || 'Bâtir dans un cadre sécurisé'}</span>
          </div>
        </div>
      </footer>

      <a className="whatsapp-float" href={`https://wa.me/${whatsapp || '22670702740'}`} target="_blank" rel="noreferrer" aria-label="Nous écrire sur WhatsApp" title="WhatsApp"><Icon name="whatsapp" size={28} /></a>
    </>
  );
}

import { Link, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import { MotDuDg, PolitiqueRse, Presentation, Qualite } from './pages/About.jsx';
import Products from './pages/Products.jsx';
import Catalog from './pages/Catalog.jsx';
import Projects from './pages/Projects.jsx';
import { NewsDetail, NewsList } from './pages/News.jsx';
import Gallery from './pages/Gallery.jsx';
import {
  BalanceRequest, ParcelIdentification, ProvisionalCertificate, Reclamations, TitleTracking,
} from './pages/Services.jsx';
import Subscription from './pages/Subscription.jsx';
import Offers from './pages/Offers.jsx';
import Contact from './pages/Contact.jsx';
import AdminApp from './admin/AdminApp.jsx';
import { PageHero, useTitle } from './components/ui.jsx';

function NotFound() {
  useTitle('Page introuvable');
  return (
    <>
      <PageHero eyebrow="Erreur 404" title="Page introuvable" subtitle="La page que vous recherchez n’existe pas ou a été déplacée." crumbs={[{ label: 'Page introuvable' }]} />
      <section className="section">
        <div className="container" style={{ textAlign: 'center' }}>
          <Link to="/" className="btn btn-primary">Retour à l’accueil</Link>
        </div>
      </section>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/admin/*" element={<AdminApp />} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="presentation" element={<Presentation />} />
        <Route path="mot-du-dg" element={<MotDuDg />} />
        <Route path="qualite" element={<Qualite />} />
        <Route path="politique-rse" element={<PolitiqueRse />} />
        <Route path="produits" element={<Catalog />} />
        <Route path="parcelles-viabilisees" element={<Products type="parcelles" />} />
        <Route path="maisons-residences" element={<Products type="maisons-residences" />} />
        <Route path="plateaux-residentiels" element={<Products type="plateaux-residentiels" />} />
        <Route path="plateaux-de-bureaux" element={<Products type="plateaux-bureaux" />} />
        <Route path="realisations" element={<Projects type="realises" />} />
        <Route path="projets-en-cours" element={<Projects type="en-cours" />} />
        <Route path="projets-a-venir" element={<Projects type="a-venir" />} />
        <Route path="reserves-foncieres" element={<Projects type="reserves" />} />
        <Route path="actualites" element={<NewsList />} />
        <Route path="actualites/:slug" element={<NewsDetail />} />
        <Route path="galeries" element={<Gallery />} />
        <Route path="services/souscription" element={<Subscription />} />
        <Route path="services/suivi-des-titres-de-propriete" element={<TitleTracking />} />
        <Route path="services/demander-un-solde" element={<BalanceRequest />} />
        <Route path="services/demande-didentification-de-parcelle" element={<ParcelIdentification />} />
        <Route path="services/demande-dattestation-provisoire" element={<ProvisionalCertificate />} />
        <Route path="services/reclamations" element={<Reclamations />} />
        <Route path="offres/offres-de-stage" element={<Offers type="stage" />} />
        <Route path="offres/appels-doffres" element={<Offers type="appels-offres" />} />
        <Route path="offres/plan-de-passation-de-marche" element={<Offers type="plan-passation" />} />
        <Route path="offres/cahier-de-charge" element={<Offers type="cahier-charge" />} />
        <Route path="contact" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

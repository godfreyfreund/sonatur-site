import { Link, useOutletContext } from 'react-router-dom';
import { useFetch } from '../api.js';
import { EmptyState, ErrorBox, Loading, PageHero, Prose, useTitle } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';

function AboutPage({ slug, eyebrow, crumb }) {
  const { settings } = useOutletContext();
  const contact = settings.contact || {};
  const { data, loading, error } = useFetch(`/api/pages/${slug}`);
  useTitle(data?.title || crumb);

  return (
    <>
      <PageHero
        eyebrow={eyebrow}
        title={data?.title || crumb}
        subtitle={data?.subtitle}
        crumbs={[{ label: 'À propos' }, { label: crumb }]}
      />
      <section className="section">
        <div className="container">
          {loading && <Loading />}
          {error && <ErrorBox message={error} />}
          {data && (
            <div className="two-col">
              <div>
                {data.intro && <p className="lead" style={{ marginBottom: 22, fontSize: '1.1rem' }}>{data.intro}</p>}
                <Prose paragraphs={data.body || []} />
                {data.pdf_url && (
                  <div style={{ marginTop: 26 }}>
                    <a className="btn btn-primary" href={data.pdf_url} target="_blank" rel="noreferrer"><Icon name="download" size={18} /> Télécharger le document (PDF)</a>
                  </div>
                )}
              </div>
              <aside>
                {data.image_url && (
                  <div className="side-card">
                    <img src={data.image_url} alt={data.title} />
                    <div className="side-card-body">
                      <h3>{data.title}</h3>
                      <p>{data.subtitle}</p>
                    </div>
                  </div>
                )}
                <div className="callout">
                  <h3>Besoin d’informations ?</h3>
                  <p>
                    Service client : <a href={`tel:${(contact.phoneMain || '').replace(/\s/g, '')}`}>{contact.phoneMain || '+226 25 30 17 73'}</a>
                    <br />
                    WhatsApp : <a href={`https://wa.me/${(contact.whatsapp || '22670702740').replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer">{contact.phoneCommercial || '+226 70 70 27 40'}</a>
                    <br />
                    E-mail : <a href={`mailto:${contact.email || 'sonatur@sonatur.bf'}`}>{contact.email || 'sonatur@sonatur.bf'}</a>
                  </p>
                  <div style={{ marginTop: 14 }}>
                    <Link to="/contact" className="btn btn-outline btn-sm">Nous écrire</Link>
                  </div>
                </div>
              </aside>
            </div>
          )}
          {!loading && !error && !data && <EmptyState title="Page introuvable">Cette page n’est pas encore publiée.</EmptyState>}
        </div>
      </section>
    </>
  );
}

export function Presentation() {
  return <AboutPage slug="presentation" eyebrow="À propos" crumb="Présentation" />;
}
export function MotDuDg() {
  return <AboutPage slug="mot-du-dg" eyebrow="À propos" crumb="Mot du DG" />;
}
export function Qualite() {
  return <AboutPage slug="qualite" eyebrow="À propos" crumb="Politique qualité" />;
}
export function PolitiqueRse() {
  return <AboutPage slug="politique-rse" eyebrow="À propos" crumb="Politique RSE" />;
}

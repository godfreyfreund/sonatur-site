import { Link } from 'react-router-dom';
import { useFetch } from '../api.js';
import { EmptyState, ErrorBox, Loading, PageHero, PRODUCT_LABELS, useTitle } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';

const CONFIG = {
  parcelles: {
    title: 'Parcelles viabilisées',
    eyebrow: 'Nos produits — Terrains',
    crumb: 'Parcelles viabilisées',
    intro:
      "En matière d’habitat et d’urbanisation, et dans le souci d’améliorer constamment le cadre de vie, la SONATUR a fait ses preuves dans l’acquisition et la viabilisation de terrains, la production et la commercialisation de parcelles. La SONATUR dispose actuellement de parcelles en vente sur les sites suivants :",
    empty: 'Aucune parcelle disponible pour le moment. Revenez plus tard !',
  },
  'plateaux-residentiels': {
    title: 'Plateaux résidentiels',
    eyebrow: 'Nos produits — Résidentiels',
    crumb: 'Plateaux résidentiels',
    intro:
      "La SONATUR propose également une gamme de plateaux résidentiels modernes et fonctionnels, adaptés aux besoins des familles et des particuliers. Ces plateaux, situés dans des quartiers bien équipés, offrent un cadre de vie agréable et sécurisé aux futurs acquéreurs.",
    empty: 'Aucun plateau résidentiel disponible pour le moment. Revenez plus tard !',
  },
  'plateaux-bureaux': {
    title: 'Plateaux de bureaux',
    eyebrow: 'Nos produits — Bureaux',
    crumb: 'Plateaux de bureaux',
    intro:
      "Pour répondre aux besoins des entreprises, la SONATUR met en vente des plateaux de bureaux stratégiquement implantés. Ces espaces de travail, dotés d’infrastructures de qualité, favorisent la productivité et le développement des activités économiques.",
    empty: 'Aucun plateau de bureaux disponible pour le moment. Revenez plus tard !',
  },
};

export default function Products({ type }) {
  const cfg = CONFIG[type] || CONFIG.parcelles;
  useTitle(cfg.title);
  const { data, loading, error } = useFetch(`/api/products?type=${type}`);

  return (
    <>
      <PageHero eyebrow={cfg.eyebrow} title={cfg.title} subtitle={cfg.intro} crumbs={[{ label: 'Nos produits' }, { label: cfg.crumb }]} />
      <section className="section">
        <div className="container">
          {loading && <Loading />}
          {error && <ErrorBox message={error} />}
          {!loading && !error && data && data.length === 0 && <EmptyState title={cfg.empty}>Nos équipes commerciales restent à votre disposition pour vous informer.</EmptyState>}
          {data && data.length > 0 && (
            <>
              <div className="section-head">
                <span className="eyebrow">{data.length} offre{data.length > 1 ? 's' : ''} disponible{data.length > 1 ? 's' : ''}</span>
                <h2>{PRODUCT_LABELS[type]}</h2>
              </div>
              <div className="grid grid-3">
                {data.map((p) => (
                  <article className="card" key={p.id} id={p.slug}>
                    {p.image_url && <div className="card-img"><img src={p.image_url} alt={p.title} loading="lazy" /></div>}
                    <div className="card-body">
                      <div className="card-meta">
                        <span className="tag">{p.status || 'Disponible'}</span>
                        {p.location && <span><Icon name="map-pin" size={14} /> {p.location}</span>}
                      </div>
                      <h3>{p.title}</h3>
                      {p.description && <p>{p.description}</p>}
                      <div className="card-meta" style={{ marginTop: 4 }}>
                        {p.price && <span><strong>Prix :</strong> {p.price}</span>}
                        {!p.price && <span><strong>Prix :</strong> nous consulter</span>}
                        {p.surface && <span><strong>Superficie :</strong> {p.surface}</span>}
                      </div>
                      {Array.isArray(p.features) && p.features.length > 0 && (
                        <ul style={{ fontSize: '0.88rem', color: 'var(--muted)', paddingLeft: 18, margin: '4px 0 0' }}>
                          {p.features.map((f, i) => <li key={i}>{f}</li>)}
                        </ul>
                      )}
                      <Link className="card-link" to={`/services/souscription?produit=${type}${p.site_code ? `&site=${p.site_code}` : ''}`}>
                        Demander une souscription <Icon name="arrow-right" size={16} />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
          <div className="cta-band" style={{ marginTop: 40 }}>
            <div>
              <h2>Intéressé par un produit ?</h2>
              <p>Déposez votre demande de souscription en ligne. Un conseiller vous contactera pour finaliser votre dossier.</p>
            </div>
            <Link className="btn btn-gold" to="/services/souscription">Souscrire en ligne</Link>
          </div>
        </div>
      </section>
    </>
  );
}

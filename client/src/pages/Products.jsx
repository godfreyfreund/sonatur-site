import { Link } from 'react-router-dom';
import { useFetch } from '../api.js';
import { EmptyState, ErrorBox, Loading, PageHero, PRODUCT_LABELS, formatMoney, useTitle } from '../components/ui.jsx';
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
  'maisons-residences': {
    title: 'Maisons & Résidences',
    eyebrow: 'Nos produits — Logements',
    crumb: 'Maisons & Résidences',
    intro:
      "La SONATUR développe des programmes de logements neufs pour les familles et les particuliers. Découvrez les maisons et villas proposées, dont les Résidences DAFRA à Bindougousso (Bobo-Dioulasso) : villas F4 extensibles R+1 à partir de 49 080 000 F CFA TTC, avec paiement échelonné sur 24 mois.",
    empty: 'Aucune maison ou résidence disponible pour le moment. Revenez plus tard !',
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

function feeSummary(subscriptionTypes) {
  const priced = (subscriptionTypes || []).filter((t) => Number(t.price || 0) > 0);
  if (priced.length === 0) return '';
  const min = Math.min(...priced.map((t) => Number(t.price)));
  return priced.length === 1 ? formatMoney(min) : `à partir de ${formatMoney(min)}`;
}

export default function Products({ type }) {
  const cfg = CONFIG[type] || CONFIG.parcelles;
  useTitle(cfg.title);
  const { data, loading, error } = useFetch(`/api/catalog/${type}`);
  const products = data?.products || [];
  const pricedTypes = (data?.subscription_types || []).filter((t) => Number(t.price || 0) > 0);
  const feeLabel = feeSummary(data?.subscription_types);

  return (
    <>
      <PageHero eyebrow={cfg.eyebrow} title={cfg.title} subtitle={cfg.intro} crumbs={[{ label: 'Nos produits', to: '/produits' }, { label: cfg.crumb }]} />
      <section className="section">
        <div className="container">
          {loading && <Loading />}
          {error && <ErrorBox message={error} />}
          {data && (
            <>
              {pricedTypes.length > 0 && (
                <div className="sub-fee-panel">
                  <div className="sub-fee-head">
                    <span className="eyebrow">Prix de souscription</span>
                    <h2>Frais de souscription — {cfg.title}</h2>
                    <p>Montant à régler en ligne pour réserver votre bien et constituer votre dossier.</p>
                  </div>
                  <div className="sub-fee-grid">
                    {pricedTypes.map((t) => (
                      <div className="sub-fee-card" key={t.code}>
                        <span>{t.name}</span>
                        <strong>{formatMoney(t.price)}</strong>
                        {t.description && <p>{t.description}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {products.length === 0 ? (
                <EmptyState title={cfg.empty}>Nos équipes commerciales restent à votre disposition pour vous informer.</EmptyState>
              ) : (
                <>
                  <div className="section-head">
                    <span className="eyebrow">
                      {products.length} bien{products.length > 1 ? 's' : ''} disponible{products.length > 1 ? 's' : ''}
                    </span>
                    <h2>{PRODUCT_LABELS[type]}</h2>
                  </div>
                  <div className="grid grid-3">
                    {products.map((p) => {
                      const siteParam = p.site_code || (type === 'maisons-residences' ? 'DAFRA' : '');
                      const subscribeUrl = `/services/souscription?produit=${encodeURIComponent(type)}${siteParam ? `&site=${encodeURIComponent(siteParam)}` : ''}&bien=${encodeURIComponent(p.id)}`;
                      return (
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
                              <span><strong>Prix :</strong> {p.price || 'nous consulter'}</span>
                              {p.surface && <span><strong>Superficie :</strong> {p.surface}</span>}
                            </div>
                            {feeLabel && (
                              <div className="sub-fee-line">
                                <Icon name="credit-card" size={15} />
                                <span>Prix de souscription : <strong>{feeLabel}</strong></span>
                              </div>
                            )}
                            {Array.isArray(p.features) && p.features.length > 0 && (
                              <ul style={{ fontSize: '0.88rem', color: 'var(--muted)', paddingLeft: 18, margin: '4px 0 0' }}>
                                {p.features.map((f, i) => <li key={i}>{f}</li>)}
                              </ul>
                            )}
                            <Link className="card-link" to={subscribeUrl}>
                              Souscrire à ce bien <Icon name="arrow-right" size={16} />
                            </Link>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </>
              )}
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

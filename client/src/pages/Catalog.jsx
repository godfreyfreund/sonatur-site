import { Link, useOutletContext } from 'react-router-dom';
import { useFetch } from '../api.js';
import { ErrorBox, Loading, PageHero, formatMoney, useTitle } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';

const TYPE_PATHS = {
  parcelles: '/parcelles-viabilisees',
  'maisons-residences': '/maisons-residences',
  'plateaux-residentiels': '/plateaux-residentiels',
  'plateaux-bureaux': '/plateaux-de-bureaux',
};

export default function Catalog() {
  useTitle('Nos produits');
  const { settings } = useOutletContext();
  const productImgs = settings?.home?.productImages || {};
  const { data, loading, error } = useFetch('/api/catalog');
  const types = data?.types || [];

  return (
    <>
      <PageHero
        eyebrow="Nos produits"
        title="Tous nos biens par type"
        subtitle="Parcelles viabilisées, maisons et résidences, plateaux résidentiels et plateaux de bureaux : choisissez un type pour voir les biens disponibles, leur prix et leur prix de souscription."
        crumbs={[{ label: 'Nos produits' }]}
      />
      <section className="section">
        <div className="container">
          {loading && <Loading />}
          {error && <ErrorBox message={error} />}
          {types.length > 0 && (
            <div className="grid grid-4">
              {types.map((t) => {
                const priced = (t.subscription_types || []).filter((s) => Number(s.price || 0) > 0);
                const path = TYPE_PATHS[t.type] || '/produits';
                const count = Number(t.product_count || 0);
                return (
                  <article className="card" key={t.type}>
                    <div className="card-img">
                      <img
                        src={productImgs[t.type] || t.image_url || '/uploads/seed/dafra-2.jpg'}
                        alt={t.label}
                        loading="lazy"
                      />
                    </div>
                    <div className="card-body">
                      <span className="tag gold">
                        {count} bien{count > 1 ? 's' : ''} disponible{count > 1 ? 's' : ''}
                      </span>
                      <h3>{t.label}</h3>
                      <p>{t.description}</p>
                      {priced.length > 0 && (
                        <div className="sub-fee-line">
                          <Icon name="credit-card" size={15} />
                          <span>
                            Prix de souscription :{' '}
                            <strong>
                              {priced.length === 1
                                ? formatMoney(priced[0].price)
                                : `à partir de ${formatMoney(t.subscription_price_min)}`}
                            </strong>
                          </span>
                        </div>
                      )}
                      <Link className="card-link" to={path}>
                        Voir les biens <Icon name="arrow-right" size={16} />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          <div className="cta-band" style={{ marginTop: 40 }}>
            <div>
              <h2>Vous ne trouvez pas le bien recherché ?</h2>
              <p>Contactez nos services commerciaux : nous vous orientons vers le type et le site adaptés à votre projet.</p>
            </div>
            <Link className="btn btn-gold" to="/services/souscription">Souscrire en ligne</Link>
          </div>
        </div>
      </section>
    </>
  );
}

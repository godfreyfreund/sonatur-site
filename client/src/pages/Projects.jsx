import { Link } from 'react-router-dom';
import { useFetch } from '../api.js';
import { EmptyState, ErrorBox, Loading, PageHero, PROJECT_LABELS, useTitle } from '../components/ui.jsx';

const CONFIG = {
  realises: {
    title: 'Réalisations',
    eyebrow: 'Nos actions témoignent',
    crumb: 'Réalisations',
    intro:
      "Depuis 1995, le projet OUAGA 2000, devenu SONATUR en 1997, a fait lentement mais sûrement ses preuves dans le domaine de l’acquisition foncière, de l’aménagement urbain puis de la commercialisation des parcelles viabilisées sur l’ensemble du territoire national. En termes d’acquis, la SONATUR compte à son actif neuf (09) sites à Ouagadougou et sept (07) sites presqu’entièrement viabilisés et commercialisés.",
    empty: 'Aucune réalisation disponible pour le moment.',
    group: true,
  },
  'en-cours': {
    title: 'Projets en cours',
    eyebrow: 'Projets',
    crumb: 'Projets en cours',
    intro:
      "Actuellement, la SONATUR met en œuvre plusieurs projets d’envergure qui témoignent de son engagement envers le développement urbain durable. Ces projets incluent la viabilisation de parcelles, la construction de plateaux résidentiels et de bureaux, ainsi que des aménagements d’espaces publics, visant à répondre aux besoins croissants de la population et à améliorer la qualité de vie dans nos villes.",
    empty: 'Aucun projet en cours disponible pour le moment. Revenez plus tard !',
  },
  'a-venir': {
    title: 'Projets à venir',
    eyebrow: 'Projets',
    crumb: 'Projets à venir',
    intro:
      "Après plus d’une vingtaine d’années d’expérience, la SONATUR s’est imposée comme un acteur incontournable dans le domaine de l’aménagement urbain et de la commercialisation de terrains viabilisés. Leader dans son domaine, la SONATUR fait de la conquête de nouveaux espaces sa priorité afin de répondre toujours présente à la demande sans cesse croissante de sa clientèle nationale et internationale.",
    empty: 'Aucun projet à venir disponible pour le moment. Revenez plus tard !',
  },
  reserves: {
    title: 'Réserves foncières',
    eyebrow: 'Nos réserves foncières',
    crumb: 'Réserves foncières',
    intro:
      "La SONATUR gère des réserves foncières constituées de terrains stratégiquement situés, destinés à être viabilisés et commercialisés. Ces réserves permettent d’anticiper les besoins en habitat et infrastructures, garantissant ainsi un développement urbain harmonieux et durable, tout en respectant les normes d’urbanisme et en intégrant des initiatives écologiques.",
    empty: 'Aucune réserve foncière disponible pour le moment.',
  },
};

function ProjectCard({ p }) {
  return (
    <article className="card">
      {p.image_url && <div className="card-img"><img src={p.image_url} alt={p.title} loading="lazy" /></div>}
      <div className="card-body">
        {p.location && <div className="card-meta"><span className="tag">{p.location}</span></div>}
        <h3>{p.title}</h3>
        {p.description && <p>{p.description}</p>}
      </div>
    </article>
  );
}

export default function Projects({ type }) {
  const cfg = CONFIG[type] || CONFIG.realises;
  useTitle(cfg.title);
  const { data, loading, error } = useFetch(`/api/projects?type=${type}`);
  const groups = cfg.group && data ? ['Ouagadougou', 'Province'].map((c) => ({ title: c, items: data.filter((p) => p.category === c) })).filter((g) => g.items.length) : [];
  const ungrouped = cfg.group && data ? data.filter((p) => !['Ouagadougou', 'Province'].includes(p.category)) : [];

  return (
    <>
      <PageHero eyebrow={cfg.eyebrow} title={cfg.title} subtitle={cfg.intro} crumbs={[{ label: 'Projets' }, { label: cfg.crumb }]} />
      <section className="section">
        <div className="container">
          {loading && <Loading />}
          {error && <ErrorBox message={error} />}
          {!loading && !error && data && data.length === 0 && <EmptyState title={cfg.empty}>Nos équipes restent à votre disposition pour plus d’informations.</EmptyState>}
          {data && data.length > 0 && groups.length > 0 && (
            <>
              {groups.map((g) => (
                <div key={g.title} style={{ marginBottom: 40 }}>
                  <div className="section-head" style={{ marginBottom: 20 }}>
                    <span className="eyebrow">Zone</span>
                    <h2 style={{ fontSize: '1.6rem' }}>{g.title}</h2>
                  </div>
                  <div className="grid grid-3">
                    {g.items.map((p) => <ProjectCard key={p.id} p={p} />)}
                  </div>
                </div>
              ))}
              {ungrouped.length > 0 && <div className="grid grid-3">{ungrouped.map((p) => <ProjectCard key={p.id} p={p} />)}</div>}
            </>
          )}
          {data && data.length > 0 && groups.length === 0 && (
            <div className="grid grid-3">
              {data.map((p) => <ProjectCard key={p.id} p={p} />)}
            </div>
          )}
          {type === 'en-cours' && (
            <div className="cta-band" style={{ marginTop: 40 }}>
              <div>
                <h2>Un projet immobilier en vue ?</h2>
                <p>Découvrez nos produits disponibles ou contactez nos services commerciaux.</p>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Link className="btn btn-gold" to="/parcelles-viabilisees">Voir les parcelles</Link>
                <Link className="btn btn-light" to="/contact">Nous contacter</Link>
              </div>
            </div>
          )}
          <p style={{ marginTop: 30, color: 'var(--muted)', fontSize: '0.9rem' }}>
            Vous consultez la rubrique <strong>{PROJECT_LABELS[type]}</strong>. Voir aussi :{' '}
            {Object.entries(PROJECT_LABELS).filter(([k]) => k !== type).map(([k, v], i, arr) => (
              <span key={k}>
                <Link to={`/${k === 'realises' ? 'realisations' : k === 'en-cours' ? 'projets-en-cours' : k === 'a-venir' ? 'projets-a-venir' : 'reserves-foncieres'}`}>{v}</Link>
                {i < arr.length - 1 ? ' · ' : ''}
              </span>
            ))}
          </p>
        </div>
      </section>
    </>
  );
}

import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useFetch } from '../api.js';
import { formatDate, useTitle } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';

function youtubeEmbed(url) {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|v=|embed\/)([A-Za-z0-9_-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

function Hero({ slides = [] }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (slides.length < 2) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), 6500);
    return () => clearInterval(timer);
  }, [slides.length]);
  useEffect(() => {
    if (index >= slides.length) setIndex(0);
  }, [slides.length, index]);
  const safeIndex = Math.min(index, Math.max(slides.length - 1, 0));

  return (
    <section className="hero">
      {slides.map((s, i) => (
        <div key={i} className={`hero-slide${i === safeIndex ? ' active' : ''}`} aria-hidden={i !== safeIndex}>
          <img src={s.image} alt={s.title} loading={i === 0 ? 'eager' : 'lazy'} />
        </div>
      ))}
      <div className="container" style={{ position: 'relative', zIndex: 2, width: '100%' }}>
        {slides[safeIndex] && (
          <div className="hero-content">
            <span className="hero-eyebrow"><Icon name="diamond" size={11} /> SONATUR — Bâtir dans un cadre sécurisé</span>
            <h1 className="hero-title">{slides[safeIndex].title}</h1>
            <p className="hero-sub">{slides[safeIndex].subtitle}</p>
            <div className="hero-actions">
              {slides[safeIndex].ctaLabel && (
                <Link className="btn btn-gold" to={slides[safeIndex].ctaLink || '/realisations'}>{slides[safeIndex].ctaLabel}</Link>
              )}
              <Link className="btn btn-ghost-light" to="/services/souscription">Souscrire en ligne</Link>
            </div>
          </div>
        )}
      </div>
      {slides.length > 1 && (
        <div className="hero-controls">
          <div className="container hero-controls-inner">
            <div className="hero-dots">
              {slides.map((_, i) => (
                <button key={i} type="button" aria-label={`Diapositive ${i + 1}`} className={`hero-dot${i === safeIndex ? ' active' : ''}`} onClick={() => setIndex(i)} />
              ))}
            </div>
            <div className="hero-arrows">
              <button type="button" className="hero-arrow" aria-label="Précédent" onClick={() => setIndex((safeIndex - 1 + slides.length) % slides.length)}>‹</button>
              <button type="button" className="hero-arrow" aria-label="Suivant" onClick={() => setIndex((safeIndex + 1) % slides.length)}>›</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default function Home() {
  useTitle('');
  const { settings } = useOutletContext();
  const hero = settings.hero || { slides: [] };
  const stats = settings.stats || [];
  const site = settings.site || {};
  const home = settings.home || {};
  const productImgs = home.productImages || {};
  const { data: products } = useFetch('/api/products?type=parcelles');
  const { data: projects } = useFetch('/api/projects?type=realises');
  const { data: current } = useFetch('/api/projects?type=en-cours');
  const { data: news } = useFetch('/api/posts?limit=3');
  const video = youtubeEmbed(site.videoUrl || 'https://youtu.be/TG6Wd15tEoQ');

  return (
    <>
      <Hero slides={hero.slides || []} />

      <section className="quick-band">
        <div className="container">
          <div className="quick-grid">
            <Link to="/services/souscription" className="quick-card accent">
              <span className="ico"><Icon name="home" size={24} /></span>
              <strong>Souscrire à un produit</strong>
              <span>Parcelles, plateaux et villas : faites votre demande en ligne.</span>
            </Link>
            <Link to="/services/suivi-des-titres-de-propriete" className="quick-card">
              <span className="ico"><Icon name="file-text" size={24} /></span>
              <strong>Suivre un titre de propriété</strong>
              <span>Consultez l’avancement de votre dossier de titre.</span>
            </Link>
            <Link to="/services/demander-un-solde" className="quick-card">
              <span className="ico"><Icon name="credit-card" size={24} /></span>
              <strong>Demander un solde</strong>
              <span>Vérifiez le montant restant à payer sur votre parcelle.</span>
            </Link>
            <Link to="/services/reclamations" className="quick-card accent">
              <span className="ico"><Icon name="pen-line" size={24} /></span>
              <strong>Faire une réclamation</strong>
              <span>Signalez une préoccupation, nous vous répondrons rapidement.</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Bienvenue à la SONATUR</span>
            <h2>Aménager la ville, bâtir dans un cadre sécurisé</h2>
            <p className="lead">
              Société d’État créée en 1997, la SONATUR acquiert, aménage et commercialise des parcelles viabilisées.
              Elle développe aussi des projets immobiliers modernes pour répondre aux besoins des populations, des entreprises et des institutions.
            </p>
          </div>
          <div className="grid grid-3">
            <article className="card">
              <div className="card-img"><img src={home.missionImage || '/uploads/seed/produit-parcelle-1.png'} alt="Visite de terrain SONATUR" loading="lazy" /></div>
              <div className="card-body">
                <span className="tag">Notre mission</span>
                <h3>Aménager et commercialiser des parcelles viabilisées</h3>
                <p>Acquérir, aménager et vendre des terrains viabilisés sur l’ensemble du territoire, avec des équipements de qualité.</p>
                <Link className="card-link" to="/presentation">En savoir plus <Icon name="arrow-right" size={16} /></Link>
              </div>
            </article>
            <article className="card">
              <div className="card-img"><img src={home.visionImage || '/uploads/seed/chantier-1.jpg'} alt="Immeuble moderne SONATUR" loading="lazy" /></div>
              <div className="card-body">
                <span className="tag gold">Notre vision</span>
                <h3>Devenir un aménageur-développeur immobilier de référence</h3>
                <p>Le Plan stratégique de développement 2022-2026 oriente la SONATUR vers des projets immobiliers innovants et des partenariats structurés.</p>
                <Link className="card-link" to="/projets-en-cours">Voir les projets en cours <Icon name="arrow-right" size={16} /></Link>
              </div>
            </article>
            <article className="card">
              <div className="card-img"><img src={home.qualityImage || '/uploads/seed/galerie-18.jpg'} alt="Politique qualité de la SONATUR" loading="lazy" /></div>
              <div className="card-body">
                <span className="tag">Qualité</span>
                <h3>Certifiée ISO 9001:2015 depuis mars 2026</h3>
                <p>La SONATUR s’engage à améliorer continuellement ses services et à renforcer la confiance de ses clients et partenaires.</p>
                <Link className="card-link" to="/qualite">Découvrir notre politique qualité <Icon name="arrow-right" size={16} /></Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="section dark tight">
        <div className="container">
          <div className="stats-grid">
            {stats.map((s, i) => (
              <div className="stat" key={i}>
                <strong className={i % 2 ? 'gold' : ''}>{s.value}</strong>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head center">
            <span className="eyebrow">Nos produits</span>
            <h2>Des terrains et des espaces pour tous vos projets</h2>
            <p className="lead">Parcelles viabilisées, maisons et résidences, plateaux résidentiels et plateaux de bureaux : la SONATUR vous accompagne dans votre installation.</p>
          </div>
          <div className="grid grid-4">
            <article className="card">
              <div className="card-img"><img src={productImgs.parcelles || '/uploads/seed/voirie-1.jpg'} alt="Parcelles viabilisées SONATUR" loading="lazy" /></div>
              <div className="card-body">
                <span className="tag">Habitat et commerce</span>
                <h3>Parcelles viabilisées</h3>
                <p>Des parcelles aménagées sur 13 sites à Ouagadougou, Bobo-Dioulasso, Ouahigouya, Dédougou, Orodara, Garango, Tougan, Ziniaré et Silmiougou.</p>
                <Link className="card-link" to="/parcelles-viabilisees">Voir les sites disponibles <Icon name="arrow-right" size={16} /></Link>
              </div>
            </article>
            <article className="card">
              <div className="card-img"><img src={productImgs['maisons-residences'] || '/uploads/seed/dafra-2.jpg'} alt="Maisons & Résidences SONATUR" loading="lazy" /></div>
              <div className="card-body">
                <span className="tag gold">Logements</span>
                <h3>Maisons &amp; Résidences</h3>
                <p>Des villas et maisons neuves, dont les Résidences DAFRA à Bindougousso (Bobo-Dioulasso) : villas F4 extensibles R+1 à partir de 49 080 000 F CFA TTC.</p>
                <Link className="card-link" to="/maisons-residences">Découvrir Maisons &amp; Résidences <Icon name="arrow-right" size={16} /></Link>
              </div>
            </article>
            <article className="card">
              <div className="card-img"><img src={productImgs['plateaux-residentiels'] || '/uploads/seed/dafra-2.jpg'} alt="Plateaux résidentiels SONATUR" loading="lazy" /></div>
              <div className="card-body">
                <span className="tag gold">Familles et particuliers</span>
                <h3>Plateaux résidentiels</h3>
                <p>Des plateaux modernes et fonctionnels dans des quartiers bien équipés, pour un cadre de vie agréable et sécurisé.</p>
                <Link className="card-link" to="/plateaux-residentiels">Découvrir les plateaux résidentiels <Icon name="arrow-right" size={16} /></Link>
              </div>
            </article>
            <article className="card">
              <div className="card-img"><img src={productImgs['plateaux-bureaux'] || '/uploads/seed/zafara-8.jpg'} alt="Plateaux de bureaux SONATUR" loading="lazy" /></div>
              <div className="card-body">
                <span className="tag">Entreprises</span>
                <h3>Plateaux de bureaux</h3>
                <p>Des espaces de travail stratégiquement implantés, dotés d’infrastructures de qualité pour développer vos activités.</p>
                <Link className="card-link" to="/plateaux-de-bureaux">Découvrir les plateaux de bureaux <Icon name="arrow-right" size={16} /></Link>
              </div>
            </article>
          </div>
          <div style={{ marginTop: 22 }}>
            <Link className="btn btn-outline" to="/produits">Voir tous nos produits par type</Link>
          </div>
          <div className="callout">
            <h3>Vous cherchez une parcelle sur un site précis ?</h3>
            <p>
              Consultez la liste des {products ? products.length : 13} sites disponibles ou contactez le service client au numéro vert{' '}
              <strong>{settings.contact?.tollFree || '80 00 13 84'}</strong>.
            </p>
          </div>
        </div>
      </section>

      {current && current.length > 0 && (
        <section className="section alt">
          <div className="container">
            <div className="section-head">
              <span className="eyebrow">Sur le terrain</span>
              <h2>Nos projets en cours</h2>
              <p className="lead">La SONATUR met en œuvre plusieurs projets d’envergure pour accompagner le développement urbain durable.</p>
            </div>
            <div className="grid grid-4">
              {current.map((p) => (
                <article className="card" key={p.id}>
                  <div className="card-img"><img src={p.image_url} alt={p.title} loading="lazy" /></div>
                  <div className="card-body">
                    <span className="tag blue">{p.location}</span>
                    <h3>{p.title}</h3>
                    <p>{p.description}</p>
                  </div>
                </article>
              ))}
            </div>
            <div style={{ marginTop: 26 }}>
              <Link className="btn btn-outline" to="/projets-en-cours">Tous les projets en cours</Link>
            </div>
          </div>
        </section>
      )}

      {projects && projects.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-head">
              <span className="eyebrow">Nos réalisations</span>
              <h2>Nos actions témoignent de notre savoir-faire</h2>
              <p className="lead">Depuis 1995, la SONATUR a aménagé des sites à Ouagadougou et dans plusieurs provinces du Burkina Faso.</p>
            </div>
            <div className="grid grid-3">
              {projects.slice(0, 6).map((p) => (
                <article className="card" key={p.id}>
                  <div className="card-img"><img src={p.image_url} alt={p.title} loading="lazy" /></div>
                  <div className="card-body">
                    <div className="card-meta"><span className="tag">{p.category || 'Réalisation'}</span><span><Icon name="map-pin" size={14} /> {p.location}</span></div>
                    <h3>{p.title}</h3>
                    <p>{p.description}</p>
                  </div>
                </article>
              ))}
            </div>
            <div style={{ marginTop: 26 }}>
              <Link className="btn btn-primary" to="/realisations">Découvrir toutes nos réalisations</Link>
            </div>
          </div>
        </section>
      )}

      {news && news.items?.length > 0 && (
        <section className="section alt">
          <div className="container">
            <div className="section-head">
              <span className="eyebrow">Actualités</span>
              <h2>La vie de la SONATUR</h2>
            </div>
            <div className="grid grid-3">
              {news.items.map((n) => (
                <article className="card news-card" key={n.id}>
                  {n.image_url && <div className="card-img"><img src={n.image_url} alt={n.title} loading="lazy" /></div>}
                  <div className="card-body">
                    <div className="news-meta"><span className="tag gold">{n.category}</span><span>{formatDate(n.published_at)}</span></div>
                    <h3>{n.title}</h3>
                    <p>{n.excerpt}</p>
                    <Link className="card-link" to={`/actualites/${n.slug}`}>Lire la suite <Icon name="arrow-right" size={16} /></Link>
                  </div>
                </article>
              ))}
            </div>
            <div style={{ marginTop: 26 }}>
              <Link className="btn btn-outline" to="/actualites">Toutes les actualités</Link>
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="container">
          <div className="two-col">
            <div>
              <span className="eyebrow">Vidéo institutionnelle</span>
              <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)' }}>Découvrez la SONATUR en images</h2>
              <p className="lead">
                Revivez les temps forts des projets de la SONATUR : Résidences DAFRA, ZAFARA PLAZZA, Silmiougou, Cissin 2020 et bien d’autres.
              </p>
              <div style={{ marginTop: 20, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <a className="btn btn-primary" href={site.videoUrl || 'https://youtu.be/TG6Wd15tEoQ'} target="_blank" rel="noreferrer"><Icon name="play" size={14} /> Voir sur YouTube</a>
                {site.surveyUrl && <a className="btn btn-outline" href={site.surveyUrl} target="_blank" rel="noreferrer">Répondre au sondage</a>}
              </div>
            </div>
            {video && (
              <div className="video-wrap">
                <iframe src={video} title="Vidéo SONATUR" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="section tight">
        <div className="container">
          <div className="cta-band">
            <div>
              <h2>Prêt à réaliser votre projet ?</h2>
              <p>Contactez nos équipes commerciales ou rendez-vous dans nos agences pour être accompagné dans vos démarches.</p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link className="btn btn-gold" to="/contact">Nous contacter</Link>
              <Link className="btn btn-light" to="/parcelles-viabilisees">Voir les parcelles</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

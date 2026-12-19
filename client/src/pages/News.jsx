import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useFetch } from '../api.js';
import { EmptyState, ErrorBox, Loading, PageHero, formatDate, useTitle } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';

export function NewsList() {
  useTitle('Actualités');
  const [page, setPage] = useState(1);
  const { data, loading, error } = useFetch(`/api/posts?page=${page}&limit=6`);

  return (
    <>
      <PageHero
        eyebrow="Actualités"
        title="Toute l’actualité de la SONATUR"
        subtitle="Projets, cérémonies, communiqués et vie de la société : retrouvez les dernières informations de la SONATUR."
        crumbs={[{ label: 'Actualités' }]}
      />
      <section className="section">
        <div className="container">
          {loading && <Loading />}
          {error && <ErrorBox message={error} />}
          {!loading && !error && data && data.items.length === 0 && <EmptyState title="Aucune actualité pour le moment." />}
          {data && data.items.length > 0 && (
            <>
              <div className="grid grid-3">
                {data.items.map((n) => (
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
              {data.pages > 1 && (
                <div className="pagination">
                  <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>‹</button>
                  {Array.from({ length: data.pages }, (_, i) => i + 1).map((p) => (
                    <button key={p} type="button" className={p === page ? 'active' : ''} onClick={() => setPage(p)}>{p}</button>
                  ))}
                  <button type="button" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>›</button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}

export function NewsDetail() {
  const { slug } = useParams();
  const { data, loading, error } = useFetch(`/api/posts/${encodeURIComponent(slug)}`);
  useTitle(data?.title || 'Actualité');
  const paragraphs = (data?.content || '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

  return (
    <>
      <PageHero
        eyebrow={data?.category || 'Actualité'}
        title={data?.title || 'Actualité'}
        subtitle={data ? formatDate(data.published_at) : ''}
        crumbs={[{ label: 'Actualités', to: '/actualites' }, { label: 'Article' }]}
      />
      <section className="section">
        <div className="container">
          {loading && <Loading />}
          {error && <ErrorBox message={error} />}
          {data && (
            <article className="article">
              {data.image_url && (
                <div className="article-hero">
                  <img src={data.image_url} alt={data.title} />
                </div>
              )}
              <div className="article-body">
                {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
              </div>
              <div style={{ marginTop: 30, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Link className="btn btn-outline" to="/actualites"><Icon name="arrow-left" size={16} /> Toutes les actualités</Link>
                <Link className="btn btn-primary" to="/services/souscription">Souscrire en ligne</Link>
              </div>
            </article>
          )}
        </div>
      </section>
    </>
  );
}

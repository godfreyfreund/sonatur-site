import { useEffect, useMemo, useState } from 'react';
import { useFetch } from '../api.js';
import { EmptyState, ErrorBox, Loading, PageHero, useTitle } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';

export default function Gallery() {
  useTitle('Galeries');
  const { data, loading, error } = useFetch('/api/gallery');
  const [category, setCategory] = useState('Toutes les photos');
  const [selected, setSelected] = useState(null);

  const categories = useMemo(() => {
    const list = [...new Set((data || []).map((g) => g.category))];
    return ['Toutes les photos', ...list];
  }, [data]);

  const items = useMemo(() => {
    if (!data) return [];
    return category === 'Toutes les photos' ? data : data.filter((g) => g.category === category);
  }, [data, category]);

  useEffect(() => {
    if (!selected) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setSelected(null);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const idx = items.findIndex((g) => g.id === selected.id);
        const next = (idx + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
        setSelected(items[next]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, items]);

  return (
    <>
      <PageHero
        eyebrow="Médiathèque"
        title="Galeries"
        subtitle="Chantiers, cérémonies, activités et autres : découvrez la SONATUR en images."
        crumbs={[{ label: 'Galeries' }]}
      />
      <section className="section">
        <div className="container">
          {loading && <Loading />}
          {error && <ErrorBox message={error} />}
          {!loading && !error && data && data.length === 0 && <EmptyState title="Aucune photo pour le moment." />}
          {data && data.length > 0 && (
            <>
              <div className="filters">
                {categories.map((c) => (
                  <button key={c} type="button" className={`filter-btn${category === c ? ' active' : ''}`} onClick={() => setCategory(c)}>
                    {c} ({c === 'Toutes les photos' ? data.length : data.filter((g) => g.category === c).length})
                  </button>
                ))}
              </div>
              <div className="gallery-grid">
                {items.map((g) => (
                  <button key={g.id} type="button" className="gallery-item" onClick={() => setSelected(g)} aria-label={`Agrandir : ${g.title}`}>
                    <img src={g.image_url} alt={g.title} loading="lazy" />
                    <span>{g.title}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
      {selected && (
        <div className="lightbox" role="dialog" aria-modal="true" onClick={() => setSelected(null)}>
          <button type="button" className="lightbox-close" aria-label="Fermer" onClick={() => setSelected(null)}><Icon name="x" size={22} /></button>
          <img src={selected.image_url} alt={selected.title} onClick={(e) => e.stopPropagation()} />
          <div className="lightbox-caption">{selected.title} — {selected.category}</div>
        </div>
      )}
    </>
  );
}

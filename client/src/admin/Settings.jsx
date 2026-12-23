import { useEffect, useState } from 'react';
import { adminApi } from '../api.js';
import ImageInput from './ImageInput.jsx';

const CONTACT_FIELDS = [
  ['address', 'Adresse', 'text'],
  ['hours', 'Horaires d’ouverture', 'text'],
  ['phoneMain', 'Téléphone principal', 'text'],
  ['phoneAlt', 'Téléphone secondaire', 'text'],
  ['phoneCommercial', 'Téléphone commercial / WhatsApp', 'text'],
  ['phoneCommercial2', 'Téléphone commercial 2', 'text'],
  ['tollFree', 'Numéro vert', 'text'],
  ['whatsapp', 'Numéro WhatsApp (format international, ex. +22670702740)', 'text'],
  ['email', 'E-mail principal', 'text'],
  ['emailAlt', 'E-mail secondaire', 'text'],
  ['mapUrl', 'Lien Google Maps (itinéraire)', 'text'],
  ['mapEmbed', 'URL d’intégration de la carte (iframe)', 'textarea'],
];

const SITE_FIELDS = [
  ['name', 'Nom court', 'text'],
  ['fullName', 'Nom complet', 'text'],
  ['baseline', 'Slogan', 'text'],
  ['description', 'Description (pied de page)', 'textarea'],
  ['surveyUrl', 'Lien du sondage', 'text'],
  ['videoUrl', 'Lien de la vidéo YouTube', 'text'],
];

export default function SettingsManager() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [savingKey, setSavingKey] = useState('');

  useEffect(() => {
    adminApi('/settings')
      .then((rows) => {
        const map = {};
        rows.forEach((r) => { map[r.key] = r.value; });
        setData({
          site: map.site || {},
          home: map.home || { productImages: {} },
          contact: map.contact || {},
          socials: map.socials || {},
          hero: map.hero || { slides: [] },
          stats: Array.isArray(map.stats) ? map.stats : [],
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function update(key, field, value) {
    setData((d) => ({ ...d, [key]: { ...d[key], [field]: value } }));
  }

  function updateList(key, list) {
    setData((d) => ({ ...d, [key]: list }));
  }

  function updateHome(field, value) {
    setData((d) => ({ ...d, home: { ...d.home, [field]: value } }));
  }

  function updateHomeProduct(key, value) {
    setData((d) => ({ ...d, home: { ...d.home, productImages: { ...(d.home.productImages || {}), [key]: value } } }));
  }

  async function save(key) {
    setSavingKey(key);
    setError('');
    setNotice('');
    try {
      await adminApi(`/settings/${key}`, { method: 'PUT', body: { value: data[key] } });
      setNotice(`Paramètres « ${key} » enregistrés.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingKey('');
    }
  }

  if (loading) return <div className="loading"><div className="spinner" />Chargement…</div>;
  if (!data) return <div className="alert error">{error || 'Impossible de charger les paramètres.'}</div>;

  const slides = data.hero.slides || [];
  const stats = data.stats || [];

  return (
    <div>
      {notice && <div className="alert success">{notice}</div>}
      {error && <div className="alert error">{error}</div>}

      <div className="panel">
        <div className="panel-head">
          <div><h2>Coordonnées</h2><p>Affichées dans l’en-tête, le pied de page, la page contact et les formulaires.</p></div>
          <button type="button" className="btn btn-primary btn-sm" disabled={savingKey === 'contact'} onClick={() => save('contact')}>{savingKey === 'contact' ? 'Enregistrement…' : 'Enregistrer'}</button>
        </div>
        <div className="form-grid">
          {CONTACT_FIELDS.map(([name, label, type]) => (
            <div key={name} className={`field${type === 'textarea' ? ' full' : ''}`}>
              <label>{label}</label>
              {type === 'textarea' ? (
                <textarea rows={2} value={data.contact[name] || ''} onChange={(e) => update('contact', name, e.target.value)} />
              ) : (
                <input type="text" value={data.contact[name] || ''} onChange={(e) => update('contact', name, e.target.value)} />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div><h2>Informations du site</h2><p>Nom, slogan, description et liens externes (sondage, vidéo).</p></div>
          <button type="button" className="btn btn-primary btn-sm" disabled={savingKey === 'site'} onClick={() => save('site')}>{savingKey === 'site' ? 'Enregistrement…' : 'Enregistrer'}</button>
        </div>
        <div className="form-grid">
          {SITE_FIELDS.map(([name, label, type]) => (
            <div key={name} className={`field${type === 'textarea' ? ' full' : ''}`}>
              <label>{label}</label>
              {type === 'textarea' ? (
                <textarea rows={3} value={data.site[name] || ''} onChange={(e) => update('site', name, e.target.value)} />
              ) : (
                <input type="text" value={data.site[name] || ''} onChange={(e) => update('site', name, e.target.value)} />
              )}
            </div>
          ))}
          <div className="field full">
            <label>Logo du site</label>
            <ImageInput value={data.site.logoUrl || ''} onChange={(v) => update('site', 'logoUrl', v)} hint="Utilisé dans l’en-tête et le pied de page." />
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div><h2>Images de la page d’accueil</h2><p>Photos des cartes « mission », « vision », « qualité » et des quatre produits.</p></div>
          <button type="button" className="btn btn-primary btn-sm" disabled={savingKey === 'home'} onClick={() => save('home')}>{savingKey === 'home' ? 'Enregistrement…' : 'Enregistrer'}</button>
        </div>
        <div className="form-grid">
          {[['missionImage', 'Carte « Notre mission »'], ['visionImage', 'Carte « Notre vision »'], ['qualityImage', 'Carte « Qualité »']].map(([name, label]) => (
            <div className="field" key={name}>
              <label>{label}</label>
              <ImageInput value={data.home[name] || ''} onChange={(v) => updateHome(name, v)} />
            </div>
          ))}
          {[['parcelles', 'Produit — Parcelles viabilisées'], ['maisons-residences', 'Produit — Maisons & Résidences'], ['plateaux-residentiels', 'Produit — Plateaux résidentiels'], ['plateaux-bureaux', 'Produit — Plateaux de bureaux']].map(([name, label]) => (
            <div className="field" key={name}>
              <label>{label}</label>
              <ImageInput value={(data.home.productImages || {})[name] || ''} onChange={(v) => updateHomeProduct(name, v)} />
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div><h2>Réseaux sociaux</h2><p>Liens affichés dans le pied de page et la barre supérieure.</p></div>
          <button type="button" className="btn btn-primary btn-sm" disabled={savingKey === 'socials'} onClick={() => save('socials')}>{savingKey === 'socials' ? 'Enregistrement…' : 'Enregistrer'}</button>
        </div>
        <div className="form-grid">
          {[['facebook', 'Facebook'], ['youtube', 'YouTube'], ['x', 'X (Twitter)']].map(([name, label]) => (
            <div className="field" key={name}>
              <label>{label}</label>
              <input type="text" value={data.socials[name] || ''} onChange={(e) => update('socials', name, e.target.value)} />
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div><h2>Diaporama d’accueil</h2><p>Images et textes du carrousel de la page d’accueil.</p></div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => updateList('hero', { ...data.hero, slides: [...slides, { title: '', subtitle: '', image: '', ctaLabel: '', ctaLink: '' }] })}>+ Ajouter une diapositive</button>
            <button type="button" className="btn btn-primary btn-sm" disabled={savingKey === 'hero'} onClick={() => save('hero')}>{savingKey === 'hero' ? 'Enregistrement…' : 'Enregistrer'}</button>
          </div>
        </div>
        {slides.map((s, i) => (
          <div className="slide-card" key={i}>
            <div className="slide-card-head">
              <span>Diapositive {i + 1}</span>
              <button type="button" className="btn btn-danger btn-sm" onClick={() => updateList('hero', { ...data.hero, slides: slides.filter((_, j) => j !== i) })}>Supprimer</button>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Titre</label>
                <input type="text" value={s.title || ''} onChange={(e) => updateList('hero', { ...data.hero, slides: slides.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} />
              </div>
              <div className="field">
                <label>Texte du bouton</label>
                <input type="text" value={s.ctaLabel || ''} onChange={(e) => updateList('hero', { ...data.hero, slides: slides.map((x, j) => (j === i ? { ...x, ctaLabel: e.target.value } : x)) })} />
              </div>
              <div className="field">
                <label>Lien du bouton</label>
                <input type="text" value={s.ctaLink || ''} onChange={(e) => updateList('hero', { ...data.hero, slides: slides.map((x, j) => (j === i ? { ...x, ctaLink: e.target.value } : x)) })} placeholder="/realisations" />
              </div>
              <div className="field">
                <label>Image de fond</label>
                <ImageInput value={s.image || ''} onChange={(v) => updateList('hero', { ...data.hero, slides: slides.map((x, j) => (j === i ? { ...x, image: v } : x)) })} />
              </div>
              <div className="field full">
                <label>Sous-titre</label>
                <textarea rows={2} value={s.subtitle || ''} onChange={(e) => updateList('hero', { ...data.hero, slides: slides.map((x, j) => (j === i ? { ...x, subtitle: e.target.value } : x)) })} />
              </div>
            </div>
          </div>
        ))}
        {slides.length === 0 && <div className="empty-state">Aucune diapositive. Ajoutez-en une.</div>}
      </div>

      <div className="panel">
        <div className="panel-head">
          <div><h2>Chiffres clés</h2><p>Statistiques affichées sur la page d’accueil.</p></div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => updateList('stats', [...stats, { value: '', label: '' }])}>+ Ajouter un chiffre</button>
            <button type="button" className="btn btn-primary btn-sm" disabled={savingKey === 'stats'} onClick={() => save('stats')}>{savingKey === 'stats' ? 'Enregistrement…' : 'Enregistrer'}</button>
          </div>
        </div>
        {stats.map((s, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '160px 1fr auto', gap: 10, marginBottom: 10 }}>
            <input type="text" value={s.value || ''} placeholder="Valeur" onChange={(e) => updateList('stats', stats.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} style={{ padding: '10px 12px', border: '1px solid #cdd9d1', borderRadius: 9 }} />
            <input type="text" value={s.label || ''} placeholder="Libellé" onChange={(e) => updateList('stats', stats.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} style={{ padding: '10px 12px', border: '1px solid #cdd9d1', borderRadius: 9 }} />
            <button type="button" className="btn btn-danger btn-sm" onClick={() => updateList('stats', stats.filter((_, j) => j !== i))}>Supprimer</button>
          </div>
        ))}
        {stats.length === 0 && <div className="empty-state">Aucun chiffre clé.</div>}
      </div>
    </div>
  );
}

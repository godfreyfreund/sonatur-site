import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useFetch } from '../api.js';
import { EmptyState, ErrorBox, Loading, PageHero, formatDate, useTitle } from '../components/ui.jsx';

const CONFIG = {
  'appels-offres': {
    title: "Appels d'offres",
    eyebrow: 'Offres',
    crumb: "Appels d'offres",
    intro: "Consultez les appels d’offres lancés par la SONATUR, leurs références, leurs dates de clôture et téléchargez les documents associés.",
    empty: "Aucun appel d'offres disponible pour le moment. Revenez plus tard !",
    hasStatusFilter: true,
  },
  stage: {
    title: 'Offres de stage',
    eyebrow: 'Offres',
    crumb: 'Offres de stage',
    intro: "Retrouvez les offres de stage et d’emploi publiées par la SONATUR. Consultez les profils recherchés et déposez votre candidature.",
    empty: 'Aucune offre de stage disponible pour le moment. Revenez plus tard !',
    hasStatusFilter: true,
  },
  'plan-passation': {
    title: 'Plan de passation de marché',
    eyebrow: 'Offres',
    crumb: 'Plan de passation de marché',
    intro: "Consultez les plans de passation de marché de la SONATUR et téléchargez les documents disponibles.",
    empty: 'Aucun plan de passation de marché disponible pour le moment. Revenez plus tard !',
    table: true,
  },
  'cahier-charge': {
    title: 'Cahiers de charges',
    eyebrow: 'Offres',
    crumb: 'Cahiers de charges',
    intro: "Retrouvez les cahiers de charges publiés par la SONATUR et téléchargez les documents associés.",
    empty: 'Aucun cahier de charges disponible pour le moment. Revenez plus tard !',
    table: true,
  },
};

function OfferRow({ offer, type, email }) {
  const isStage = type === 'stage';
  const applyLink = offer.apply_url || (email ? `mailto:${email}?subject=${encodeURIComponent(`Candidature — ${offer.title}`)}` : '');
  return (
    <article className="offer-row">
      <div>
        <div className="offer-meta">
          {offer.reference && <span><strong>Référence :</strong> {offer.reference}</span>}
          {isStage && offer.department && <span><strong>Département :</strong> {offer.department}</span>}
          {isStage && offer.contract_type && <span><strong>Type de contrat :</strong> {offer.contract_type}</span>}
          <span><strong>Publié le :</strong> {formatDate(offer.published_at)}</span>
          {offer.deadline && <span><strong>Date limite :</strong> {formatDate(offer.deadline)}</span>}
        </div>
        <h3>{offer.title}</h3>
        {offer.description && <p>{offer.description}</p>}
      </div>
      <div className="offer-actions">
        <span className={`tag ${offer.status === 'Actif' ? 'green' : 'grey'}`}>{offer.status === 'Actif' ? 'Actif' : 'Clôturé'}</span>
        {offer.file_url && (
          <a className="btn btn-outline btn-sm" href={offer.file_url} target="_blank" rel="noreferrer">
            {isStage ? 'Fiche de poste' : 'Télécharger le document'}
          </a>
        )}
        {isStage && offer.status === 'Actif' && applyLink && (
          <a className="btn btn-primary btn-sm" href={applyLink}>Postuler</a>
        )}
      </div>
    </article>
  );
}

export default function Offers({ type }) {
  const cfg = CONFIG[type] || CONFIG['appels-offres'];
  useTitle(cfg.title);
  const { settings } = useOutletContext();
  const { data, loading, error } = useFetch(`/api/offers?type=${type}`);
  const [status, setStatus] = useState('Tous les statuts');

  const items = (data || []).filter((o) => (status === 'Tous les statuts' ? true : o.status === status));

  return (
    <>
      <PageHero eyebrow={cfg.eyebrow} title={cfg.title} subtitle={cfg.intro} crumbs={[{ label: 'Offres' }, { label: cfg.crumb }]} />
      <section className="section">
        <div className="container">
          {loading && <Loading />}
          {error && <ErrorBox message={error} />}
          {!loading && !error && data && (
            <>
              {cfg.hasStatusFilter && data.length > 0 && (
                <div className="filters">
                  {['Tous les statuts', 'Actif', 'Cloture'].map((s) => (
                    <button key={s} type="button" className={`filter-btn${status === s ? ' active' : ''}`} onClick={() => setStatus(s)}>
                      {s === 'Tous les statuts' ? s : s === 'Actif' ? 'Actifs' : 'Clôturés'} ({s === 'Tous les statuts' ? data.length : data.filter((o) => o.status === s).length})
                    </button>
                  ))}
                </div>
              )}
              {data.length === 0 && <EmptyState title={cfg.empty}>Les nouvelles offres sont publiées régulièrement sur cette page.</EmptyState>}
              {data.length > 0 && items.length === 0 && <EmptyState title="Aucune offre ne correspond à ce filtre." />}
              {items.length > 0 && (cfg.table ? (
                <div className="table-wrap">
                  <table className="data">
                    <thead>
                      <tr><th>ID</th><th>Titre</th><th>Date</th><th>Document</th></tr>
                    </thead>
                    <tbody>
                      {items.map((o) => (
                        <tr key={o.id}>
                          <td>{o.reference || `#${o.id}`}</td>
                          <td className="cell-strong">{o.title}</td>
                          <td>{formatDate(o.published_at)}</td>
                          <td>
                            {o.file_url ? <a className="btn btn-outline btn-sm" href={o.file_url} target="_blank" rel="noreferrer">Télécharger</a> : <span className="cell-sub">Document non disponible</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                items.map((o) => <OfferRow key={o.id} offer={o} type={type} email={settings.contact?.email} />)
              ))}
            </>
          )}
          {type === 'stage' && (
            <div className="callout">
              <h3>Candidature spontanée</h3>
              <p>
                Aucune offre ne correspond à votre profil ? Envoyez votre dossier à{' '}
                <a href={`mailto:${settings.contact?.email || 'sonatur@sonatur.bf'}`}>{settings.contact?.email || 'sonatur@sonatur.bf'}</a>{' '}
                ou déposez-le au siège de la SONATUR. <Link to="/contact">Nous contacter</Link>.
              </p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

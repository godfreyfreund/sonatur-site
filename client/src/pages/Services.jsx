import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, useFetch } from '../api.js';
import { PageHero, useTitle, formatDate } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';

export function ServiceShell({ eyebrow, title, subtitle, crumb, children }) {
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} subtitle={subtitle} crumbs={[{ label: 'Services en ligne' }, { label: crumb }]} />
      <section className="section">
        <div className="container" style={{ maxWidth: 960 }}>{children}</div>
      </section>
    </>
  );
}

export function Field({ label, required, children, full, hint }) {
  return (
    <div className={`field${full ? ' full' : ''}`}>
      <label>
        {label}
        {required && <span className="req">*</span>}
      </label>
      {children}
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

export function SiteSelect({ value, onChange, required = true }) {
  const { data: sites } = useFetch('/api/sites');
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} required={required}>
      <option value="">Sélectionnez un site</option>
      {(sites || []).map((s) => (
        <option key={s.code} value={s.code}>{s.name}</option>
      ))}
    </select>
  );
}

function ResultAlert({ result }) {
  if (!result) return null;
  return (
    <div className="alert success">
      <strong>Demande enregistrée</strong>
      {result.message}
      {result.reference && <div><span className="ref">Référence : {result.reference}</span></div>}
    </div>
  );
}

function DossierCard({ dossier, withBalance }) {
  const steps = dossier.title_steps || [];
  return (
    <div className="result-card">
      <div className="card-meta" style={{ marginBottom: 8 }}>
        <span className="tag green">{dossier.title_status}</span>
        <span>Mis à jour le {formatDate(dossier.updated_at)}</span>
      </div>
      <h3>Dossier {dossier.dossier_number}</h3>
      <div className="dossier-grid">
        <div><span>Titulaire</span><strong>{dossier.holder_name}</strong></div>
        <div><span>Site</span><strong>{dossier.site_name || dossier.site_code}</strong></div>
        <div><span>Section</span><strong>{dossier.section}</strong></div>
        <div><span>Lot</span><strong>{dossier.lot}</strong></div>
        <div><span>Numéro de parcelle</span><strong>{dossier.parcel_number}</strong></div>
        <div><span>Statut du titre</span><strong>{dossier.title_status}</strong></div>
      </div>
      {withBalance && (
        <div className="balance-box">
          <div>
            <span>Solde restant à payer</span>
            <strong>{dossier.balance_formatted || `${Number(dossier.balance || 0).toLocaleString('fr-FR')} F CFA`}</strong>
          </div>
          {Number(dossier.balance) > 0 ? (
            <Link className="btn btn-primary btn-sm" to="/contact">Contacter le service client</Link>
          ) : (
            <span className="tag green">Dossier soldé</span>
          )}
        </div>
      )}
      {steps.length > 0 && (
        <>
          <h3 style={{ fontSize: '1rem', marginTop: 18 }}>Étapes du dossier</h3>
          <ol className="steps">
            {steps.map((s, i) => (
              <li key={i} className={s.done ? 'done' : ''}>
                <span className="step-dot">{s.done ? <Icon name="check" size={13} /> : i + 1}</span>
                <span>
                  <span className="step-label">{s.label}</span>
                  <span className="step-date">{s.date ? formatDate(s.date) : s.done ? '' : 'En attente'}</span>
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}

function LookupService({ endpoint, submitLabel, hint, title, withBalance = false }) {
  const [mode, setMode] = useState('dossier');
  const [form, setForm] = useState({ dossierNumber: '', identityNumber: '', site: '', section: '', lot: '', parcelNumber: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setResult(null);
    setBusy(true);
    try {
      const data = await api(endpoint, { method: 'POST', body: { mode, ...form } });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form className="form-card" onSubmit={onSubmit}>
        {error && <div className="alert error">{error}</div>}
        <div className="field full" style={{ marginBottom: 18 }}>
          <label>Sélectionnez votre moyen de vérification<span className="req">*</span></label>
          <div className="radio-row">
            <label className={`radio-pill${mode === 'dossier' ? ' checked' : ''}`}>
              <input type="radio" name="mode" checked={mode === 'dossier'} onChange={() => setMode('dossier')} /> Numéro de dossier
            </label>
            <label className={`radio-pill${mode === 'parcelle' ? ' checked' : ''}`}>
              <input type="radio" name="mode" checked={mode === 'parcelle'} onChange={() => setMode('parcelle')} /> Référence de la parcelle
            </label>
          </div>
        </div>
        {mode === 'dossier' ? (
          <div className="form-grid">
            <Field label="Numéro de dossier" required full hint="Exemple : SNT-2023-00125">
              <input type="text" value={form.dossierNumber} onChange={(e) => set('dossierNumber')(e.target.value)} required placeholder="SNT-AAAA-XXXXX" />
            </Field>
          </div>
        ) : (
          <div className="form-grid">
            <Field label="Numéro de pièce d’identité" required full hint="Le numéro figurant sur votre CNIB ou votre passeport.">
              <input type="text" value={form.identityNumber} onChange={(e) => set('identityNumber')(e.target.value)} required />
            </Field>
            <Field label="Site" required>
              <SiteSelect value={form.site} onChange={set('site')} />
            </Field>
            <Field label="Section" required>
              <input type="text" value={form.section} onChange={(e) => set('section')(e.target.value)} required />
            </Field>
            <Field label="Lot" required>
              <input type="text" value={form.lot} onChange={(e) => set('lot')(e.target.value)} required />
            </Field>
            <Field label="Numéro de la parcelle" required>
              <input type="text" value={form.parcelNumber} onChange={(e) => set('parcelNumber')(e.target.value)} required />
            </Field>
          </div>
        )}
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Vérification…' : submitLabel}</button>
          {hint && <span className="hint" style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>{hint}</span>}
        </div>
      </form>
      {result && (result.found ? <DossierCard dossier={result.dossier} withBalance={withBalance} /> : (
        <div className="alert success" style={{ marginTop: 20 }}>
          <strong>{title} transmise</strong>
          {result.message}
          <div><span className="ref">Référence : {result.reference}</span></div>
        </div>
      ))}
    </>
  );
}

export function TitleTracking() {
  useTitle('Suivre un titre de propriété');
  return (
    <ServiceShell
      eyebrow="Service en ligne"
      title="Suivre un titre de propriété"
      subtitle="Pour rester informé sur l’avancement de l’obtention de votre titre de propriété, utilisez notre formulaire de suivi. Vous connaîtrez les différentes étapes de votre dossier et serez tenu au courant des évolutions."
      crumb="Suivi d’un titre"
    >
      <LookupService
        endpoint="/api/services/title-tracking"
        submitLabel="Vérifier le titre"
        hint="Formulaire de suivi des titres de propriété à partir de 2015."
        title="Demande"
      />
    </ServiceShell>
  );
}

export function BalanceRequest() {
  useTitle('Demander un solde');
  return (
    <ServiceShell
      eyebrow="Service en ligne"
      title="Demander un solde"
      subtitle="Pour simplifier vos transactions, soumettez une demande de solde via notre formulaire en ligne. Vous connaîtrez l’état de votre paiement et faciliterez vos démarches administratives."
      crumb="Demande de solde"
    >
      <LookupService
        endpoint="/api/services/balance-request"
        submitLabel="Effectuer la demande de solde"
        title="Demande de solde"
        withBalance
      />
      <div className="callout">
        <h3>Comment ça marche ?</h3>
        <p>
          Indiquez votre numéro de dossier. Le solde s’affiche immédiatement si votre dossier figure dans notre base.
          Sinon, votre demande est transmise au service client qui vous répondra. Pensez à vérifier votre numéro de dossier sur votre récépissé de souscription.
        </p>
      </div>
    </ServiceShell>
  );
}

function ApplicantFields({ form, set }) {
  return (
    <>
      <Field label="Nom" required>
        <input type="text" value={form.lastName} onChange={(e) => set('lastName')(e.target.value)} required />
      </Field>
      <Field label="Prénom(s)" required>
        <input type="text" value={form.firstName} onChange={(e) => set('firstName')(e.target.value)} required />
      </Field>
      <Field label="N° CNIB" required>
        <input type="text" value={form.identityNumber} onChange={(e) => set('identityNumber')(e.target.value)} required />
      </Field>
      <Field label="Téléphone" required>
        <input type="tel" value={form.phone} onChange={(e) => set('phone')(e.target.value)} required placeholder="+226 ..." />
      </Field>
      <Field label="Adresse e-mail">
        <input type="email" value={form.email} onChange={(e) => set('email')(e.target.value)} />
      </Field>
      <Field label="En qualité de" required>
        <select value={form.capacity} onChange={(e) => set('capacity')(e.target.value)} required>
          <option value="">Sélectionnez…</option>
          <option>Propriétaire</option>
          <option>Autre</option>
        </select>
      </Field>
      <Field label="N° Dossier">
        <input type="text" value={form.dossierNumber} onChange={(e) => set('dossierNumber')(e.target.value)} />
      </Field>
      <Field label="Site" required>
        <SiteSelect value={form.site} onChange={set('site')} />
      </Field>
      <Field label="Parcelle" required>
        <input type="text" value={form.parcelNumber} onChange={(e) => set('parcelNumber')(e.target.value)} required />
      </Field>
      <Field label="Lot" required>
        <input type="text" value={form.lot} onChange={(e) => set('lot')(e.target.value)} required />
      </Field>
      <Field label="Section" required>
        <input type="text" value={form.section} onChange={(e) => set('section')(e.target.value)} required />
      </Field>
    </>
  );
}

const EMPTY_APPLICANT = {
  lastName: '', firstName: '', identityNumber: '', phone: '', email: '', capacity: '',
  dossierNumber: '', site: '', parcelNumber: '', lot: '', section: '',
};

export function ParcelIdentification() {
  useTitle("Demande d'identification de parcelle");
  const [form, setForm] = useState(EMPTY_APPLICANT);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setResult(null);
    setBusy(true);
    try {
      const data = await api('/api/services/identification', { method: 'POST', body: form });
      setResult(data);
      setForm(EMPTY_APPLICANT);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ServiceShell
      eyebrow="Service en ligne"
      title="Demande d’identification de parcelle"
      subtitle="Pour faciliter vos démarches administratives et garantir l’exactitude de vos informations, soumettez une demande d’identification de parcelle via notre formulaire en ligne."
      crumb="Identification de parcelle"
    >
      <form className="form-card" onSubmit={onSubmit}>
        {error && <div className="alert error">{error}</div>}
        <ResultAlert result={result} />
        <div className="form-grid">
          <ApplicantFields form={form} set={set} />
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Envoi…' : 'Soumettre la demande'}</button>
        </div>
      </form>
    </ServiceShell>
  );
}

export function ProvisionalCertificate() {
  useTitle("Demande d'attestation provisoire");
  const [form, setForm] = useState(EMPTY_APPLICANT);
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setResult(null);
    if (!file) {
      setError('La quittance de solde au format PDF est obligatoire.');
      return;
    }
    if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') {
      setError('La quittance de solde doit être un fichier PDF.');
      return;
    }
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    fd.append('receipt', file);
    setBusy(true);
    try {
      const data = await api('/api/services/attestation', { method: 'POST', body: fd });
      setResult(data);
      setForm(EMPTY_APPLICANT);
      setFile(null);
      e.target.reset();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ServiceShell
      eyebrow="Service en ligne"
      title="Demande d’attestation provisoire"
      subtitle="Pour faciliter vos démarches administratives et garantir l’exactitude de vos informations, soumettez une demande d’attestation provisoire via notre formulaire en ligne."
      crumb="Attestation provisoire"
    >
      <form className="form-card" onSubmit={onSubmit}>
        {error && <div className="alert error">{error}</div>}
        <ResultAlert result={result} />
        <div className="form-grid">
          <ApplicantFields form={form} set={set} />
          <Field label="Quittance de solde (PDF)" required full hint="Fichier PDF uniquement, 5 Mo maximum.">
            <input className="file-input" type="file" accept="application/pdf,.pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} required />
          </Field>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Envoi…' : 'Soumettre la demande'}</button>
        </div>
      </form>
    </ServiceShell>
  );
}

export function Reclamations() {
  useTitle('Réclamations');
  const [form, setForm] = useState({
    lastName: '', firstName: '', identityNumber: '', nature: '', phone: '', email: '',
    site: '', section: '', lot: '', parcelNumber: '', description: '',
  });
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setResult(null);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (file) fd.append('attachment', file);
    setBusy(true);
    try {
      const data = await api('/api/services/reclamation', { method: 'POST', body: fd });
      setResult(data);
      setForm({ lastName: '', firstName: '', identityNumber: '', nature: '', phone: '', email: '', site: '', section: '', lot: '', parcelNumber: '', description: '' });
      setFile(null);
      e.target.reset();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ServiceShell
      eyebrow="Service en ligne"
      title="Réclamations"
      subtitle="Si vous avez une préoccupation ou une insatisfaction, remplissez notre formulaire de réclamation en ligne. Nous nous engageons à traiter votre demande avec sérieux et à vous apporter une réponse dans les meilleurs délais."
      crumb="Réclamations"
    >
      <form className="form-card" onSubmit={onSubmit}>
        {error && <div className="alert error">{error}</div>}
        <ResultAlert result={result} />
        <div className="form-grid">
          <Field label="Nom" required>
            <input type="text" value={form.lastName} onChange={(e) => set('lastName')(e.target.value)} required />
          </Field>
          <Field label="Prénom(s)" required>
            <input type="text" value={form.firstName} onChange={(e) => set('firstName')(e.target.value)} required />
          </Field>
          <Field label="N° NIP ou CNIB/Passeport" required>
            <input type="text" value={form.identityNumber} onChange={(e) => set('identityNumber')(e.target.value)} required />
          </Field>
          <Field label="Nature de la réclamation" required>
            <input type="text" value={form.nature} onChange={(e) => set('nature')(e.target.value)} required placeholder="Ex. : problème de bornage, paiement, titre…" />
          </Field>
          <Field label="Numéro de téléphone" required>
            <input type="tel" value={form.phone} onChange={(e) => set('phone')(e.target.value)} required />
          </Field>
          <Field label="Adresse e-mail">
            <input type="email" value={form.email} onChange={(e) => set('email')(e.target.value)} />
          </Field>
          <Field label="Site" required>
            <SiteSelect value={form.site} onChange={set('site')} />
          </Field>
          <Field label="Section" required>
            <input type="text" value={form.section} onChange={(e) => set('section')(e.target.value)} required />
          </Field>
          <Field label="Lot" required>
            <input type="text" value={form.lot} onChange={(e) => set('lot')(e.target.value)} required />
          </Field>
          <Field label="Numéro de la parcelle" required>
            <input type="text" value={form.parcelNumber} onChange={(e) => set('parcelNumber')(e.target.value)} required />
          </Field>
          <Field label="Pièce jointe" full hint="Facultatif : image (JPG, PNG, WebP) ou PDF, 5 Mo maximum.">
            <input className="file-input" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </Field>
          <Field label="Précisez clairement votre problème" required full>
            <textarea value={form.description} onChange={(e) => set('description')(e.target.value)} required rows={5} maxLength={4000} />
          </Field>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer la réclamation'}</button>
        </div>
      </form>
    </ServiceShell>
  );
}

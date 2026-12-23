import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import {
  PAYMENT_CATEGORY_ICONS, PAYMENT_STATUS_CLASS, formatDate, paymentMethodBrand, useTitle,
} from '../components/ui.jsx';
import Icon from '../components/icons.jsx';
import { Field, ServiceShell } from './Services.jsx';

const STEPS = ['Votre demande', 'Type de bien', 'Bien', 'Paiement', 'Confirmation'];

const PRODUCT_TYPE_MAP = {
  'Parcelle': 'parcelles',
  'Villa (Résidences DAFRA)': 'maisons-residences',
  'Plateau résidentiel': 'plateaux-residentiels',
  'Plateau de bureau': 'plateaux-bureaux',
};

const EMPTY_FORM = {
  productType: '', site: '', lastName: '', firstName: '',
  identityType: 'CNIB', identityNumber: '', phone: '', email: '', message: '',
};

// Le prix d'un bien peut etre un texte libre (ex. « A partir de 49 080 000 F CFA TTC »)
// ou un nombre : on affiche le texte tel quel, ou le nombre formate.
function formatProductPrice(price) {
  const raw = String(price ?? '').trim();
  if (!raw) return '';
  const num = Number(raw.replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(num) && num > 0 ? `${num.toLocaleString('fr-FR')} F CFA` : raw;
}

function Stepper({ current }) {
  return (
    <ol className="pay-stepper" aria-label="Étapes de la souscription">
      {STEPS.map((label, index) => (
        <li key={label} className={index < current ? 'done' : index === current ? 'active' : ''}>
          <span className="step-dot">{index < current ? <Icon name="check" size={13} /> : index + 1}</span>
          <span className="step-label">{label}</span>
        </li>
      ))}
    </ol>
  );
}

function MethodIcon({ category, icon, size = 22 }) {
  const name = icon || PAYMENT_CATEGORY_ICONS[category] || 'wallet';
  return <Icon name={name} size={size} />;
}

function CopyButton({ value, label = 'Copier' }) {
  const [copied, setCopied] = useState(false);
  async function copy(e) {
    e.preventDefault();
    e.stopPropagation();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* presse-papiers indisponible */ }
  }
  return (
    <button type="button" className={`copy-btn${copied ? ' copied' : ''}`} onClick={copy} aria-label={copied ? 'Référence copiée' : `${label} la référence`}>
      <Icon name={copied ? 'check' : 'copy'} size={13} />
      <span>{copied ? 'Copié !' : label}</span>
    </button>
  );
}

function formatCountdown(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function cardBrand(number) {
  const n = String(number || '').replace(/\D/g, '');
  if (/^4/.test(n)) return { key: 'visa', label: 'Visa' };
  if (/^(5[1-5]|2[2-7])/.test(n)) return { key: 'mastercard', label: 'Mastercard' };
  if (/^3[47]/.test(n)) return { key: 'amex', label: 'American Express' };
  if (/^(6011|65|64[4-9])/.test(n)) return { key: 'discover', label: 'Discover' };
  return { key: 'other', label: 'Carte bancaire' };
}

function luhnValid(num) {
  let sum = 0;
  let alt = false;
  for (let i = num.length - 1; i >= 0; i -= 1) {
    let d = Number(num[i]);
    if (alt) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    alt = !alt;
  }
  return num.length > 0 && sum % 10 === 0;
}

function CardForm({ reference, amountFormatted, onPaid }) {
  const [number, setNumber] = useState('');
  const [holder, setHolder] = useState('');
  const [exp, setExp] = useState('');
  const [cvv, setCvv] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const digits = number.replace(/\D/g, '');
  const brand = cardBrand(digits);
  const formattedNumber = digits.replace(/(.{4})/g, '$1 ').trim();

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (holder.trim().length < 2) { setError('Indiquez le nom du titulaire de la carte.'); return; }
    if (digits.length < 13 || !luhnValid(digits)) { setError('Le numéro de carte est invalide.'); return; }
    const [mm, yy] = exp.split('/');
    const expMonth = Number(mm);
    const shortYear = Number(yy);
    if (!expMonth || expMonth < 1 || expMonth > 12 || !shortYear || String(yy).length !== 2) {
      setError("Date d'expiration invalide (format MM/AA).");
      return;
    }
    const expYear = 2000 + shortYear;
    const now = new Date();
    if (expYear < now.getFullYear() || (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)) {
      setError('Cette carte est expirée.');
      return;
    }
    if (cvv.length < 3) { setError('Le code de sécurité (CVV) est invalide.'); return; }
    if (!proofFile) { setError('Joignez une capture (preuve) de paiement.'); return; }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('number', digits);
      fd.append('holder', holder.trim());
      fd.append('expMonth', String(expMonth));
      fd.append('expYear', String(expYear));
      fd.append('cvv', cvv);
      fd.append('proof', proofFile);
      const updated = await api(`/api/payments/${reference}/card-demo`, {
        method: 'POST',
        body: fd,
      });
      onPaid(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card-pay" onSubmit={submit}>
      <div className={`card-preview brand-${brand.key}`} aria-hidden="true">
        <div className="card-preview-top">
          <span className="card-chip" />
          <span className="card-preview-brand">{brand.label}</span>
        </div>
        <div className="card-preview-number">{formattedNumber || '•••• •••• •••• ••••'}</div>
        <div className="card-preview-meta">
          <div><span>Titulaire</span><strong>{holder ? holder.toUpperCase() : 'NOM DU TITULAIRE'}</strong></div>
          <div><span>Expire</span><strong>{exp || 'MM/AA'}</strong></div>
        </div>
      </div>
      {error && <div className="alert error">{error}</div>}
      <div className="card-fields">
        <Field label="Nom du titulaire" required>
          <input type="text" value={holder} onChange={(e) => setHolder(e.target.value)} autoComplete="cc-name" placeholder="Ex. Awa OUEDRAOGO" required />
        </Field>
        <Field label="Numéro de carte" required>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="cc-number"
            value={formattedNumber}
            onChange={(e) => setNumber(e.target.value.replace(/\D/g, '').slice(0, 19))}
            placeholder="4242 4242 4242 4242"
            required
          />
        </Field>
        <div className="card-field-row">
          <Field label="Expiration (MM/AA)" required>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="cc-exp"
              value={exp}
              onChange={(e) => {
                const d = e.target.value.replace(/\D/g, '').slice(0, 4);
                setExp(d.length <= 2 ? d : `${d.slice(0, 2)}/${d.slice(2)}`);
              }}
              placeholder="12/28"
              required
            />
          </Field>
          <Field label="CVV" required>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="cc-csc"
              value={cvv}
              onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="123"
              required
            />
          </Field>
        </div>
        <Field label="Capture de paiement (preuve)" required hint="Capture d’écran ou reçu au format JPG, PNG, WebP ou PDF (5 Mo maximum). Obligatoire pour la vérification.">
          <input
            className="file-input"
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={(e) => setProofFile(e.target.files?.[0] || null)}
            required
          />
        </Field>
      </div>
      <div className="card-pay-foot">
        <span><Icon name="lock" size={14} /> Mode démonstration — aucun débit réel. Le numéro complet et le CVV ne sont pas conservés. Le paiement sera validé par nos services après vérification de la capture.</span>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Envoi…' : `Envoyer la preuve (${amountFormatted})`}
        </button>
      </div>
    </form>
  );
}

function Receipt({ payment }) {
  const payer = `${payment.request?.firstName || ''} ${payment.request?.lastName || ''}`.trim();
  return (
    <div className="receipt">
      <div className="receipt-head">
        <div className="receipt-brand">
          <strong>SONATUR</strong>
          <span>Société Nationale d’Aménagement des Terrains Urbains</span>
        </div>
        <div className="receipt-title">
          <span>Reçu de paiement</span>
          <strong>{payment.reference}</strong>
          <CopyButton value={payment.reference} />
        </div>
      </div>
      <div className="alert success">
        <strong>Paiement confirmé</strong>
        {payment.confirmation_message}
      </div>
      <div className="dossier-grid">
        <div><span>Référence du paiement</span><strong>{payment.reference}</strong></div>
        <div><span>Référence de la demande</span><strong>{payment.request?.reference}</strong></div>
        <div><span>Date de paiement</span><strong>{formatDate(payment.paid_at, true)}</strong></div>
        <div><span>Montant réglé</span><strong>{payment.amount_formatted}</strong></div>
        <div><span>Moyen de paiement</span><strong>{payment.method_name}</strong></div>
        <div><span>Payeur</span><strong>{payer || '—'}</strong></div>
        <div><span>Produit</span><strong>{payment.request?.productType}</strong></div>
        {payment.request?.parcelType && (
          <div><span>Type de bien</span><strong>{payment.request.parcelType}</strong></div>
        )}
        {payment.request?.parcelTitle && (
          <div><span>Bien choisi</span><strong>{payment.request.parcelTitle}</strong></div>
        )}
        <div><span>Site</span><strong>{payment.request?.site_name || payment.request?.site}</strong></div>
        {payment.payer_reference && (
          <div><span>Référence de transaction</span><strong>{payment.payer_reference}</strong></div>
        )}
        {payment.details?.charged_amount && (
          <div>
            <span>Montant débité</span>
            <strong>{Number(payment.details.charged_amount).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {payment.details.charged_currency || 'EUR'}</strong>
          </div>
        )}
      </div>
      <p className="receipt-note">
        Ce reçu atteste du règlement des frais de souscription. Conservez-le avec votre référence de demande.
        Un conseiller vous contactera pour la suite de la procédure.
      </p>
      <div className="form-actions no-print">
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          <Icon name="printer" size={16} /> Imprimer le reçu
        </button>
        <Link className="btn btn-outline" to="/contact">Contacter un conseiller</Link>
      </div>
    </div>
  );
}

function PaymentDetails({ payment, referenceOnly = false }) {
  const m = payment.method || {};
  const isManual = !['stripe', 'paypal'].includes(payment.provider);
  const showInstructions = !referenceOnly && isManual && payment.status !== 'À confirmer';
  return (
    <div className="pay-instructions">
      {showInstructions && m.instructions && (
        <div className="pay-instruction-block">
          <h3>Comment payer ?</h3>
          <p className="pre-line">{m.instructions}</p>
        </div>
      )}
      {showInstructions && m.account_number && (
        <div className="pay-account">
          <span>{m.account_label || 'Coordonnées de paiement'}</span>
          <strong>{m.account_number}</strong>
        </div>
      )}
      {(referenceOnly || showInstructions) && (
        <div className="pay-ref-box">
          <Icon name="file-text" size={18} />
          <div className="pay-ref-copy">
            <span>Référence à rappeler dans votre paiement</span>
            <strong>{payment.reference}</strong>
            <CopyButton value={payment.reference} />
          </div>
        </div>
      )}
      {payment.provider === 'paypal' && payment.details?.charged_amount && (
        <div className="pay-conversion">
          Montant débité par PayPal : <strong>{Number(payment.details.charged_amount).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {payment.details.charged_currency || 'EUR'}</strong>
          {payment.details.eur_rate ? ` (taux appliqué : 1 EUR = ${Number(payment.details.eur_rate).toLocaleString('fr-FR')} F CFA)` : ''}
        </div>
      )}
    </div>
  );
}

function PaymentPanel({ reference, retour, annule, onReferenceChange }) {
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [payerReference, setPayerReference] = useState('');
  const [payerPhone, setPayerPhone] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [nowTs, setNowTs] = useState(Date.now());
  const confirmStarted = useRef(false);

  const load = useCallback(async () => {
    setLoadError('');
    try {
      const data = await api(`/api/payments/${reference}`);
      setPayment(data);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [reference]);

  useEffect(() => {
    confirmStarted.current = false;
    setLoading(true);
    setPayment(null);
    setActionError('');
    setNotice('');
    setNowTs(Date.now());
    load();
  }, [load]);

  useEffect(() => {
    if (!payment) return undefined;
    const timer = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [payment]);

  async function restart() {
    if (!payment?.request?.reference) return;
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      const next = await api('/api/payments', {
        method: 'POST',
        body: { requestReference: payment.request.reference, methodCode: payment.method_code },
      });
      if (['stripe', 'paypal'].includes(next.provider) && !next.card_demo) {
        const ready = await api(`/api/payments/${next.reference}/checkout`, { method: 'POST' });
        if (ready.checkout_url) {
          window.location.assign(ready.checkout_url);
          return;
        }
      }
      if (onReferenceChange) onReferenceChange(next.reference);
      setNotice('Nouvelle référence de paiement créée. Le chronomètre a redémarré.');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const confirm = useCallback(async () => {
    setConfirming(true);
    setActionError('');
    try {
      const updated = await api(`/api/payments/${reference}/confirm`, { method: 'POST' });
      setPayment(updated);
      setNotice('Paiement confirmé. Votre reçu est disponible ci-dessous.');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setConfirming(false);
    }
  }, [reference]);

  useEffect(() => {
    if (!payment || !retour || annule || confirmStarted.current) return;
    if (['stripe', 'paypal'].includes(payment.provider) && !['Payé', 'Remboursé'].includes(payment.status)) {
      confirmStarted.current = true;
      confirm();
    }
  }, [payment, retour, annule, confirm]);

  async function launchCheckout() {
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      const updated = await api(`/api/payments/${reference}/checkout`, { method: 'POST' });
      setPayment(updated);
      if (updated.checkout_url) {
        if (updated.provider === 'link') {
          setNotice('Lien de paiement prêt. Cliquez sur « Ouvrir le lien de paiement » ci-dessous pour régler, puis déclarez votre paiement.');
        } else {
          window.location.assign(updated.checkout_url);
          return;
        }
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function declare(e) {
    e.preventDefault();
    if (!payerReference.trim()) {
      setActionError('Indiquez la référence de transaction ou le numéro de reçu.');
      return;
    }
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      const fd = new FormData();
      fd.append('payerReference', payerReference.trim());
      if (payerPhone.trim()) fd.append('payerPhone', payerPhone.trim());
      if (proofFile) fd.append('proof', proofFile);
      const updated = await api(`/api/payments/${reference}/declare`, { method: 'POST', body: fd });
      setPayment(updated);
      setPayerReference('');
      setPayerPhone('');
      setProofFile(null);
      setNotice('Votre paiement a été déclaré. Nos services le vérifient avant validation définitive.');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <div className="loading"><div className="spinner" />Chargement du paiement…</div>;
  }
  if (loadError || !payment) {
    return (
      <div className="form-card">
        <div className="alert error">{loadError || 'Paiement introuvable.'}</div>
        <Link to="/services/souscription" className="btn btn-primary">Retour à la souscription</Link>
      </div>
    );
  }

  const isOnline = ['stripe', 'paypal'].includes(payment.provider);
  const canRetry = ['En attente', 'Échoué'].includes(payment.status);
  const isManual = !isOnline;
  const currentStep = payment.status === 'Payé' ? 4 : 3;
  const payerName = `${payment.request?.firstName || ''} ${payment.request?.lastName || ''}`.trim();
  const expiresAt = payment.expires_at ? new Date(payment.expires_at).getTime() : null;
  const remainingMs = expiresAt ? Math.max(0, expiresAt - nowTs) : null;
  const timerExpired = Boolean(expiresAt && remainingMs === 0 && canRetry);
  const timerUrgent = Boolean(remainingMs !== null && remainingMs > 0 && remainingMs < 120000);

  return (
    <>
      <Stepper current={currentStep} />
      <div className="form-card pay-shell">
        <div className="pay-head">
          <div>
            <span className="eyebrow">Paiement de la souscription</span>
            <h2>{payment.method_name}</h2>
          </div>
          <span className={`badge ${PAYMENT_STATUS_CLASS[payment.status] || 'grey'}`}>{payment.status}</span>
        </div>

        {canRetry && expiresAt && (
          <div className={`pay-timer${timerExpired ? ' expired' : timerUrgent ? ' urgent' : ''}`}>
            <Icon name="timer" size={20} />
            {timerExpired ? (
              <span><strong>Délai expiré</strong> — Cette référence n’est plus valable. Relancez le paiement pour en obtenir une nouvelle.</span>
            ) : (
              <span>Temps restant pour régler : <strong className="pay-timer-clock">{formatCountdown(remainingMs)}</strong></span>
            )}
          </div>
        )}

        <div className="pay-recap compact">
          <div>
            <span>Référence du paiement</span>
            <span className="ref-copy-line"><strong>{payment.reference}</strong><CopyButton value={payment.reference} /></span>
          </div>
          <div><span>Référence de la demande</span><strong>{payment.request?.reference}</strong></div>
          <div><span>Demandeur</span><strong>{payerName || '—'}</strong></div>
          <div><span>Produit et site</span><strong>{payment.request?.productType} — {payment.request?.site_name || payment.request?.site}</strong></div>
          {payment.request?.parcelType && (
            <div><span>Type de bien</span><strong>{payment.request.parcelType}</strong></div>
          )}
          <div className="pay-recap-amount"><span>{payment.deposit_label}</span><strong>{payment.amount_formatted}</strong></div>
        </div>

        {confirming && (
          <div className="alert info">
            <Icon name="refresh" size={16} /> Vérification de votre paiement auprès du fournisseur…
          </div>
        )}

        {payment.status === 'Payé' && <Receipt payment={payment} />}

        {payment.status !== 'Payé' && (
          <>
            {annule && payment.status === 'En attente' && (
              <div className="alert info">
                <strong>Paiement interrompu</strong>
                Vous avez quitté la page de paiement sans valider. Aucun montant n’a été débité. Vous pouvez réessayer ci-dessous.
              </div>
            )}
            {payment.status === 'À confirmer' && (
              <div className="alert info">
                <strong>Paiement en cours de vérification</strong>
                Votre déclaration a bien été reçue. Nos services vérifient le règlement avant de valider définitivement votre paiement.
                {payment.payer_reference && <div><span className="ref">Référence déclarée : {payment.payer_reference}</span></div>}
                {payment.card_demo && payment.proof_url && (
                  <div style={{ marginTop: 8 }}>
                    <a href={payment.proof_url} target="_blank" rel="noreferrer">Voir la capture envoyée <Icon name="external-link" size={14} /></a>
                  </div>
                )}
              </div>
            )}
            {payment.status === 'Échoué' && (
              <div className="alert error">
                <strong>Paiement échoué</strong>
                Le paiement n’a pas abouti. Vous pouvez réessayer ou choisir un autre moyen de paiement.
              </div>
            )}
            {['Remboursé', 'Annulé'].includes(payment.status) && (
              <div className="alert info">
                <strong>{payment.status === 'Remboursé' ? 'Paiement remboursé' : 'Paiement annulé'}</strong>
                {payment.status === 'Remboursé'
                  ? 'Ce paiement a fait l’objet d’un remboursement. Contactez nos services pour toute question.'
                  : 'Ce paiement a été annulé. Contactez nos services ou déposez une nouvelle demande.'}
              </div>
            )}
            {notice && <div className="alert success">{notice}</div>}
            {actionError && (
              <div className="alert error">
                <strong>Action impossible</strong>
                {actionError}
                {isOnline && canRetry && (
                  <div style={{ marginTop: 10 }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={launchCheckout} disabled={busy}>
                      Réessayer le paiement
                    </button>
                  </div>
                )}
              </div>
            )}

            {isOnline && payment.status !== 'Remboursé' && payment.status !== 'Annulé' && (
              <>
                <PaymentDetails payment={payment} />
                {payment.card_demo ? (
                  canRetry && !timerExpired ? (
                    <CardForm
                      reference={payment.reference}
                      amountFormatted={payment.amount_formatted}
                      onPaid={(updated) => {
                        setPayment(updated);
                        setNotice('Capture envoyée. Votre paiement carte (mode démonstration) est en attente de validation par nos services.');
                      }}
                    />
                  ) : null
                ) : canRetry && !timerExpired && (
                  <div className="form-actions">
                    <button type="button" className="btn btn-primary" onClick={launchCheckout} disabled={busy || confirming}>
                      <Icon name="lock" size={16} />
                      {busy ? 'Redirection…' : payment.provider_ref ? 'Réessayer le paiement' : `Payer ${payment.amount_formatted}`}
                    </button>
                  </div>
                )}
              </>
            )}

            {isManual && payment.status === 'À confirmer' && (
              <>
                <PaymentDetails payment={payment} />
                {payment.proof_url && (
                  <p className="pay-proof-link">
                    <a href={payment.proof_url} target="_blank" rel="noreferrer">
                      Voir la preuve de paiement envoyée <Icon name="external-link" size={14} />
                    </a>
                  </p>
                )}
                <div className="form-actions">
                  <button type="button" className="btn btn-outline" onClick={() => { setActionError(''); load(); }} disabled={busy}>
                    <Icon name="refresh" size={15} /> Actualiser le statut
                  </button>
                </div>
              </>
            )}

            {timerExpired && (
              <div className="alert error">
                <strong>Délai de paiement expiré</strong>
                Le temps imparti pour régler cette référence est écoulé. Aucun montant n’a été débité.
                Relancez le paiement pour obtenir une nouvelle référence et un nouveau délai.
                <div style={{ marginTop: 12 }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={restart} disabled={busy}>
                    <Icon name="refresh" size={15} /> {busy ? 'Relance…' : 'Relancer le paiement'}
                  </button>
                </div>
              </div>
            )}

            {isManual && canRetry && !timerExpired && (
              <>
                <PaymentDetails payment={payment} referenceOnly={payment.card_demo} />
                {payment.card_demo ? (
                  <CardForm
                    reference={payment.reference}
                    amountFormatted={payment.amount_formatted}
                    onPaid={(updated) => {
                      setPayment(updated);
                      setNotice('Capture envoyée. Votre paiement carte (mode démonstration) est en attente de validation par nos services.');
                    }}
                  />
                ) : (
                  <>
                {payment.provider === 'link' && (
                  <div className="form-actions" style={{ marginTop: 0, marginBottom: 18 }}>
                    {payment.checkout_url ? (
                      <a className="btn btn-primary" href={payment.checkout_url} target="_blank" rel="noreferrer">
                        <Icon name="external-link" size={16} /> Ouvrir le lien de paiement
                      </a>
                    ) : (
                      <button type="button" className="btn btn-primary" onClick={launchCheckout} disabled={busy}>
                        <Icon name="external-link" size={16} /> {busy ? 'Préparation…' : 'Préparer le lien de paiement'}
                      </button>
                    )}
                  </div>
                )}
                <form className="pay-declare" onSubmit={declare}>
                  <h3>Déclarer mon paiement</h3>
                  <p>
                    Après votre règlement, renseignez la référence de transaction ou le numéro de reçu.
                    Nos services vérifient l’opération avant de confirmer votre paiement.
                  </p>
                  <div className="form-grid">
                    <Field label="Référence de transaction / n° de reçu" required>
                      <input
                        type="text"
                        value={payerReference}
                        onChange={(e) => setPayerReference(e.target.value)}
                        placeholder="Ex. OM-2026-123456"
                        required
                      />
                    </Field>
                    <Field label="Téléphone utilisé pour le paiement">
                      <input
                        type="tel"
                        value={payerPhone}
                        onChange={(e) => setPayerPhone(e.target.value)}
                        placeholder="+226 ..."
                      />
                    </Field>
                    <Field label="Preuve de paiement (facultatif)" full hint="Capture d’écran ou reçu au format JPG, PNG, WebP ou PDF (5 Mo maximum).">
                      <input
                        className="file-input"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                      />
                    </Field>
                  </div>
                  <div className="form-actions">
                    <button type="submit" className="btn btn-primary" disabled={busy}>
                      {busy ? 'Envoi…' : 'J’ai payé — envoyer pour vérification'}
                    </button>
                  </div>
                </form>
                  </>
                )}
              </>
            )}
          </>
        )}

        <div className="pay-help no-print">
          Besoin d’aide ? <Link to="/contact">Contactez un conseiller</Link> ou appelez le numéro vert.
          <div style={{ marginTop: 10 }}>
            <Link to="/services/souscription" className="btn btn-outline btn-sm">
              <Icon name="arrow-left" size={15} /> Nouvelle demande
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

export default function Subscription() {
  const { settings } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const paymentRef = params.get('paiement');
  const retour = params.get('retour') === '1';
  const annule = params.get('annule') === '1';
  const prefillProduct = { parcelles: 'Parcelle', 'maisons-residences': 'Villa (Résidences DAFRA)', 'plateaux-residentiels': 'Plateau résidentiel', 'plateaux-bureaux': 'Plateau de bureau' }[params.get('produit')] || '';
  const prefillSite = params.get('site') || '';
  const pendingBien = Number(params.get('bien')) || 0;
  useTitle(paymentRef ? 'Paiement de la souscription' : 'Souscrire à un produit');

  const [form, setForm] = useState({ ...EMPTY_FORM, productType: prefillProduct, site: prefillSite });
  const [sites, setSites] = useState([]);
  const [requestInfo, setRequestInfo] = useState(null);
  const [parcelType, setParcelType] = useState(null);
  const [chosenType, setChosenType] = useState('');
  const [parcelTypes, setParcelTypes] = useState([]);
  const [typesLoading, setTypesLoading] = useState(true);
  const [typesError, setTypesError] = useState('');
  const [typeBusy, setTypeBusy] = useState('');
  const [selectedParcel, setSelectedParcel] = useState(null);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState('');
  const [parcelBusy, setParcelBusy] = useState('');
  const [options, setOptions] = useState(null);
  const [optionsError, setOptionsError] = useState('');
  const [selectedMethod, setSelectedMethod] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    api('/api/sites').then(setSites).catch(() => {});
  }, []);

  const typeProduct = requestInfo ? requestInfo.productType : form.productType;
  useEffect(() => {
    if (!typeProduct || (requestInfo && parcelType)) {
      if (!typeProduct) setParcelTypes([]);
      return undefined;
    }
    let cancelled = false;
    setTypesLoading(true);
    setTypesError('');
    api(`/api/services/subscription/parcel-types?product=${encodeURIComponent(typeProduct)}`)
      .then((data) => { if (!cancelled) setParcelTypes(data.types || []); })
      .catch((err) => { if (!cancelled) setTypesError(err.message); })
      .finally(() => { if (!cancelled) setTypesLoading(false); });
    return () => { cancelled = true; };
  }, [typeProduct, requestInfo, parcelType]);

  // Charge les parcelles (produits) du type correspondant une fois le type choisi.
  useEffect(() => {
    if (!parcelType || selectedParcel) return undefined;
    const productType = PRODUCT_TYPE_MAP[requestInfo?.productType];
    if (!productType) {
      setProducts([]);
      return undefined;
    }
    let cancelled = false;
    setProductsLoading(true);
    setProductsError('');
    api(`/api/products?type=${encodeURIComponent(productType)}`)
      .then((data) => { if (!cancelled) setProducts(Array.isArray(data) ? data : (data.items || [])); })
      .catch((err) => { if (!cancelled) setProductsError(err.message); })
      .finally(() => { if (!cancelled) setProductsLoading(false); });
    return () => { cancelled = true; };
  }, [parcelType, selectedParcel, requestInfo]);

  useEffect(() => {
    if (paymentRef) return;
    setOptionsError('');
    api('/api/payments/options')
      .then((data) => {
        setOptions(data);
        const firstAvailable = (data.methods || []).find((m) => m.available);
        setSelectedMethod((current) => current || firstAvailable?.code || '');
      })
      .catch((err) => setOptionsError(err.message));
  }, [paymentRef]);

  function siteLabel(code) {
    return sites.find((s) => s.code === code)?.name
      || (code === 'DAFRA' ? 'Résidences DAFRA — Bindougousso, Bobo-Dioulasso' : code);
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    if (!form.productType) {
      setError('Choisissez un produit.');
      return;
    }
    setBusy(true);
    try {
      const data = await api('/api/services/subscription', { method: 'POST', body: form });
      setRequestInfo({
        reference: data.reference,
        productType: form.productType,
        siteLabel: siteLabel(form.site),
        fullName: `${form.firstName} ${form.lastName}`.trim(),
        email: form.email,
        amount: data.amount,
        amountFormatted: data.amount_formatted,
        depositLabel: data.deposit_label,
      });
      // Le type de parcelle est choisi a l'etape suivante (page dediee),
      // pas dans le formulaire : on laisse parcelType null pour afficher la selection.
      setParcelType(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function selectParcelType(type) {
    setTypeBusy(type.code);
    setError('');
    try {
      const data = await api('/api/services/subscription/parcel-type', {
        method: 'POST',
        body: { reference: requestInfo.reference, parcelType: type.code },
      });
      const price = Number(data.price || type.price || 0);
      setParcelType({ code: data.parcelTypeCode || type.code, name: data.parcelType || type.name, price });
      setRequestInfo((prev) => ({
        ...prev,
        amount: price > 0 ? price : prev.amount,
        amountFormatted: price > 0
          ? `${price.toLocaleString('fr-FR')} F CFA`
          : prev.amountFormatted,
      }));
      if (pendingBien) {
        try {
          const bien = await api('/api/services/subscription/parcel', {
            method: 'POST',
            body: { reference: requestInfo.reference, productId: pendingBien },
          });
          setSelectedParcel({
            id: bien.parcelId || pendingBien,
            title: bien.parcelTitle || 'Bien sélectionné',
            price: Number(bien.price || 0),
            productPrice: Number(bien.productPrice || 0),
          });
        } catch {
          // Bien présélectionné indisponible : le client le choisit dans la liste.
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message);
    } finally {
      setTypeBusy('');
    }
  }

  async function selectProduct(product) {
    setParcelBusy(product.id);
    setError('');
    try {
      const data = await api('/api/services/subscription/parcel', {
        method: 'POST',
        body: { reference: requestInfo.reference, productId: product.id },
      });
      setSelectedParcel({
        id: product.id,
        title: product.title,
        price: Number(data.price || 0),
        productPrice: Number(data.productPrice || 0),
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message);
    } finally {
      setParcelBusy('');
    }
  }

  async function startPayment() {
    if (!requestInfo) return;
    if (!selectedMethod) {
      setError('Choisissez un moyen de paiement.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const payment = await api('/api/payments', {
        method: 'POST',
        body: { requestReference: requestInfo.reference, methodCode: selectedMethod },
      });
      if (['stripe', 'paypal'].includes(payment.provider) && !payment.card_demo) {
        const ready = await api(`/api/payments/${payment.reference}/checkout`, { method: 'POST' });
        if (ready.checkout_url) {
          window.location.assign(ready.checkout_url);
          return;
        }
      }
      setParams({ paiement: payment.reference });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (paymentRef) {
    return (
      <ServiceShell
        eyebrow="Service en ligne"
        title="Paiement de la souscription"
        subtitle="Réglez les frais de souscription par carte bancaire, PayPal, Mobile Money, virement ou espèces. Votre reçu est disponible dès validation du paiement."
        crumb="Paiement de la souscription"
      >
        <PaymentPanel reference={paymentRef} retour={retour} annule={annule} onReferenceChange={(ref) => setParams({ paiement: ref })} />
      </ServiceShell>
    );
  }

  if (requestInfo && parcelType && !selectedParcel && productsLoading) {
    return (
      <ServiceShell
        eyebrow="Service en ligne"
        title="Sélection du bien"
        subtitle="Chargement des biens disponibles…"
        crumb="Bien"
      >
        <Stepper current={2} />
        <div className="form-card pay-shell">
          <div className="loading"><div className="spinner" />Chargement des biens…</div>
        </div>
      </ServiceShell>
    );
  }

  if (requestInfo && parcelType && !selectedParcel && (products.length > 0 || productsError)) {
    return (
      <ServiceShell
        eyebrow="Service en ligne"
        title="Sélection du bien"
        subtitle="Votre type de bien est enregistré. Choisissez maintenant le bien qui correspond à votre projet."
        crumb="Bien"
      >
        <Stepper current={2} />
        <div className="form-card pay-shell">
          <div className="pay-head">
            <div>
              <span className="eyebrow">Étape 3 sur 5</span>
              <h2>Quel bien souhaitez-vous ?</h2>
            </div>
            <span className="badge blue">Demande enregistrée</span>
          </div>
          <div className="pay-recap">
            <div><span>Référence de la demande</span><strong>{requestInfo.reference}</strong></div>
            <div><span>Demandeur</span><strong>{requestInfo.fullName}</strong></div>
            <div><span>Produit</span><strong>{requestInfo.productType}</strong></div>
            <div><span>Type de bien</span><strong>{parcelType.name}</strong></div>
            <div><span>Site</span><strong>{requestInfo.siteLabel}</strong></div>
          </div>
          {error && <div className="alert error">{error}</div>}
          {productsError && <div className="alert error">{productsError}</div>}
          {products.length === 0 && !productsError && (
            <div className="alert error">
              Aucun bien disponible pour ce type. Contactez nos services au numéro vert.
            </div>
          )}
          {products.length > 0 && (
            <div className="parcel-types" role="radiogroup" aria-label="Bien">
              {products.map((p) => (
                <article key={p.id} className="parcel-type-card">
                  {p.image_url && (
                    <div className="parcel-type-image">
                      <img src={p.image_url} alt={p.title} />
                    </div>
                  )}
                  <span className="parcel-type-ico"><Icon name="map-pin" size={24} /></span>
                  <h3>{p.title}</h3>
                  {p.location && <p>{p.location}</p>}
                  {p.surface && <p className="cell-sub">Superficie : {p.surface}</p>}
                  {p.price && (
                    <p className="parcel-type-price">
                      Prix : <strong>{formatProductPrice(p.price)}</strong>
                    </p>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => selectProduct(p)}
                    disabled={Boolean(parcelBusy)}
                  >
                    {parcelBusy === p.id ? 'Enregistrement…' : 'Choisir ce bien'}
                  </button>
                </article>
              ))}
            </div>
          )}
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => { setParcelType(null); setSelectedParcel(null); setError(''); }}
              disabled={Boolean(parcelBusy)}
            >
              <Icon name="arrow-left" size={15} /> Modifier le type de bien
            </button>
          </div>
        </div>
      </ServiceShell>
    );
  }

  if (requestInfo && !parcelType) {
    return (
      <ServiceShell
        eyebrow="Service en ligne"
        title="Sélection du type de bien"
        subtitle="Votre demande est enregistrée. Choisissez le type de parcelle qui correspond à votre projet avant de régler les frais de souscription."
        crumb="Type de bien"
      >
        <Stepper current={1} />
        <div className="form-card pay-shell">
          <div className="pay-head">
            <div>
              <span className="eyebrow">Étape 2 sur 5</span>
              <h2>Quel type de bien souhaitez-vous ?</h2>
            </div>
            <span className="badge blue">Demande enregistrée</span>
          </div>
          <div className="pay-recap">
            <div><span>Référence de la demande</span><strong>{requestInfo.reference}</strong></div>
            <div><span>Demandeur</span><strong>{requestInfo.fullName}</strong></div>
            <div><span>Produit</span><strong>{requestInfo.productType}</strong></div>
            <div><span>Site</span><strong>{requestInfo.siteLabel}</strong></div>
            <div className="pay-recap-amount">
              <span>{requestInfo.depositLabel}</span>
              <strong>{requestInfo.amountFormatted}</strong>
            </div>
          </div>
          {error && <div className="alert error">{error}</div>}
          {typesError && <div className="alert error">{typesError}</div>}
          {typesLoading && <div className="loading"><div className="spinner" />Chargement des types disponibles…</div>}
          {!typesLoading && !typesError && parcelTypes.length === 0 && (
            <div className="alert error">
              Aucun type n’est disponible pour le moment. Contactez nos services au numéro vert.
            </div>
          )}
          {parcelTypes.length > 0 && (
            <div className="parcel-types" role="radiogroup" aria-label="Type de bien">
              {parcelTypes.map((t) => (
                <article key={t.code} className="parcel-type-card">
                  {t.image_url && (
                    <div className="parcel-type-image">
                      <img src={t.image_url} alt={t.name} />
                    </div>
                  )}
                  <span className="parcel-type-ico"><Icon name={t.icon || 'home'} size={24} /></span>
                  <h3>{t.name}</h3>
                  {t.description && <p>{t.description}</p>}
                  {Number(t.price || 0) > 0 && (
                    <p className="parcel-type-price">
                      Frais de souscription : <strong>{Number(t.price).toLocaleString('fr-FR')} F CFA</strong>
                    </p>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => selectParcelType(t)}
                    disabled={Boolean(typeBusy)}
                  >
                    {typeBusy === t.code ? 'Enregistrement…' : 'Choisir ce type'}
                  </button>
                </article>
              ))}
            </div>
          )}
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => { setRequestInfo(null); setParcelType(null); setError(''); }}
              disabled={Boolean(typeBusy)}
            >
              <Icon name="arrow-left" size={15} /> Modifier ma demande
            </button>
          </div>
        </div>
        <div className="callout">
          <h3>Besoin d’aide ?</h3>
          <p>
            Numéro vert : <strong>{settings.contact?.tollFree || '80 00 13 84'}</strong> ·
            Services commerciaux : <a href={`https://wa.me/${(settings.contact?.whatsapp || '22670702740').replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer">{settings.contact?.phoneCommercial || '+226 70 70 27 40'}</a> ·
            <Link to="/contact"> Nous écrire</Link>
          </p>
        </div>
      </ServiceShell>
    );
  }

  const canShowPayment = requestInfo && parcelType && (
    selectedParcel ||
    !PRODUCT_TYPE_MAP[requestInfo.productType] ||
    (products.length === 0 && !productsLoading && !productsError)
  );
  if (canShowPayment) {
    const methods = options?.methods || [];
    const selected = methods.find((m) => m.code === selectedMethod);
    return (
      <ServiceShell
        eyebrow="Service en ligne"
        title="Souscrire à un produit"
        subtitle="Votre type de bien est enregistré. Choisissez maintenant votre moyen de paiement pour régler les frais de souscription."
        crumb="Souscription"
      >
        <Stepper current={3} />
        <div className="form-card pay-shell">
          <div className="pay-head">
            <div>
              <span className="eyebrow">Étape 4 sur 5</span>
              <h2>Choisissez votre moyen de paiement</h2>
            </div>
            <span className="badge blue">Demande enregistrée</span>
          </div>
          <div className="pay-recap">
            <div><span>Référence de la demande</span><strong>{requestInfo.reference}</strong></div>
            <div><span>Demandeur</span><strong>{requestInfo.fullName}</strong></div>
            <div><span>Produit</span><strong>{requestInfo.productType}</strong></div>
            <div><span>Type de bien</span><strong>{parcelType.name}</strong></div>
            {selectedParcel && (
              <div><span>Bien choisi</span><strong>{selectedParcel.title}</strong></div>
            )}
            <div><span>Site</span><strong>{requestInfo.siteLabel}</strong></div>
            <div className="pay-recap-amount">
              <span>{requestInfo.depositLabel}</span>
              <strong>{requestInfo.amountFormatted}</strong>
            </div>
          </div>
          {options?.depositNote && <p className="pay-note">{options.depositNote}</p>}
          {optionsError && <div className="alert error">{optionsError}</div>}
          {error && <div className="alert error">{error}</div>}
          {!options && !optionsError && <div className="loading"><div className="spinner" />Chargement des moyens de paiement…</div>}
          {options && methods.length === 0 && (
            <div className="alert error">
              Aucun moyen de paiement n’est disponible pour le moment. Contactez nos services au numéro vert.
            </div>
          )}
          {methods.length > 0 && (
            <div
              className={`pay-methods layout-${options?.methodsLayout || 'grid'} cols-${options?.methodsColumns || 2}`}
              role="radiogroup"
              aria-label="Moyens de paiement"
            >
              {methods.map((m) => {
                const checked = selectedMethod === m.code;
                const brand = paymentMethodBrand(m);
                return (
                  <button
                    key={m.code}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    className={`pay-method brand-${brand}${checked ? ' checked' : ''}${!m.available ? ' disabled' : ''}`}
                    style={m.brand_color ? { borderLeftColor: m.brand_color } : undefined}
                    disabled={!m.available}
                    onClick={() => { setSelectedMethod(m.code); setError(''); }}
                  >
                    {m.logo_url ? (
                      <img src={m.logo_url} alt={m.name} className="pay-method-logo" />
                    ) : (
                      <span
                        className={`pay-method-ico brand-${brand}`}
                        style={m.brand_color ? { background: m.brand_color + '1a', color: m.brand_color } : undefined}
                      >
                        <MethodIcon category={m.category} icon={m.icon} />
                      </span>
                    )}
                    <span className="pay-method-body">
                      <strong>{m.name}</strong>
                      {m.description && <span>{m.description}</span>}
                      {!m.available && <em className="pay-unavailable">Indisponible pour le moment</em>}
                    </span>
                    <span className="pay-method-radio" aria-hidden="true">{checked && <Icon name="check" size={14} />}</span>
                  </button>
                );
              })}
            </div>
          )}
          {selected && selected.instructions && (
            <div className="pay-selected-note">
              <Icon name="shield-check" size={18} />
              <span>{selected.instructions}</span>
            </div>
          )}
          <div className="pay-security">
            <Icon name="shield-check" size={18} />
            <span>
              Paiement sécurisé. Aucune donnée de carte n’est enregistrée sur ce site : les paiements en ligne
              sont traités par Stripe et PayPal. Les paiements Mobile Money, virement et espèces sont vérifiés par nos services.
            </span>
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-primary" onClick={startPayment} disabled={busy || !selectedMethod}>
              <Icon name="lock" size={16} />
              {busy ? 'Préparation du paiement…' : `Payer ${requestInfo.amountFormatted}`}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => { setParcelType(null); setSelectedParcel(null); setProducts([]); setError(''); }}
              disabled={busy}
            >
              Modifier le type de bien
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => { setRequestInfo(null); setParcelType(null); setError(''); }}
              disabled={busy}
            >
              Modifier ma demande
            </button>
          </div>
        </div>
        <div className="callout">
          <h3>Besoin d’aide ?</h3>
          <p>
            Numéro vert : <strong>{settings.contact?.tollFree || '80 00 13 84'}</strong> ·
            Services commerciaux : <a href={`https://wa.me/${(settings.contact?.whatsapp || '22670702740').replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer">{settings.contact?.phoneCommercial || '+226 70 70 27 40'}</a> ·
            <Link to="/contact"> Nous écrire</Link>
          </p>
        </div>
      </ServiceShell>
    );
  }

  return (
    <ServiceShell
      eyebrow="Service en ligne"
      title="Souscrire à un produit"
      subtitle="Parcelle viabilisée, maison et résidence, plateau résidentiel ou plateau de bureau : choisissez un type, consultez les biens et réglez les frais de souscription en ligne. Un conseiller vous accompagne jusqu’à la prise en charge en agence."
      crumb="Souscription"
    >
      <Stepper current={0} />
      <div className="panel" style={{ background: '#fff', borderRadius: 14, border: '1px solid #e5ede7', padding: '24px 26px', marginBottom: 22 }}>
        <h3 style={{ marginBottom: 8 }}>Procédure de souscription</h3>
        <ol className="steps" style={{ marginTop: 6 }}>
          <li><span className="step-dot">1</span><span><span className="step-label">Remplir et valider le formulaire de demande en ligne</span></span></li>
          <li><span className="step-dot">2</span>            <span><span className="step-label">Choisir le type et le bien souhaités</span></span></li>
          <li><span className="step-dot">3</span><span><span className="step-label">Régler les frais de souscription : carte bancaire, PayPal, Mobile Money, virement ou espèces</span></span></li>
          <li><span className="step-dot">4</span><span><span className="step-label">Recevoir votre reçu de paiement et la confirmation de prise en charge</span></span></li>
          <li><span className="step-dot">5</span><span><span className="step-label">Poursuivre la constitution du dossier avec votre conseiller</span></span></li>
        </ol>
        {options && (
          <div className="pay-intro-amount">
            <Icon name="credit-card" size={18} />
            <span>
              {options.depositLabel} à régler après validation de la demande : <strong>{options.amountFormatted}</strong>.
            </span>
          </div>
        )}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
          <Link className="btn btn-primary btn-sm" to="/parcelles-viabilisees">Voir les produits disponibles</Link>
          <Link className="btn btn-outline btn-sm" to="/contact">Contacter un conseiller</Link>
        </div>
      </div>

      <form className="form-card" onSubmit={onSubmit}>
        {error && <div className="alert error">{error}</div>}
        <h3>Demande de souscription</h3>
        <p className="form-intro">Les champs marqués d’un astérisque sont obligatoires. Choisissez votre produit, puis son type et le bien souhaité : vous passerez ensuite au paiement des frais de souscription.</p>
        <div className="form-grid">
          <Field label="Produit souhaité" required>
            <select value={form.productType} onChange={(e) => { set('productType')(e.target.value); setChosenType(''); setError(''); }} required>
              <option value="">Sélectionnez un produit</option>
              <option value="Parcelle">Parcelles viabilisées</option>
              <option value="Villa (Résidences DAFRA)">Maisons &amp; Résidences</option>
              <option value="Plateau résidentiel">Plateaux résidentiels</option>
              <option value="Plateau de bureau">Plateaux de bureaux</option>
            </select>
          </Field>
          {form.productType && (
            <div className="hint" style={{ gridColumn: '1 / -1', marginTop: 4 }}>
              Le type de maison ou de parcelle souhaité sera sélectionné à l’étape suivante.
            </div>
          )}
          <Field label="Site" required>
            <select value={form.site} onChange={(e) => set('site')(e.target.value)} required>
              <option value="">Sélectionnez un site</option>
              {(sites || []).map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
              <option value="DAFRA">Résidences DAFRA — Bindougousso, Bobo-Dioulasso</option>
            </select>
          </Field>
          <Field label="Nom" required>
            <input type="text" value={form.lastName} onChange={(e) => set('lastName')(e.target.value)} required />
          </Field>
          <Field label="Prénom(s)" required>
            <input type="text" value={form.firstName} onChange={(e) => set('firstName')(e.target.value)} required />
          </Field>
          <Field label="Type de pièce d’identité" required>
            <select value={form.identityType} onChange={(e) => set('identityType')(e.target.value)} required>
              <option>CNIB</option>
              <option>Passeport</option>
              <option>NIF</option>
            </select>
          </Field>
          <Field label="Numéro de pièce d’identité" required>
            <input type="text" value={form.identityNumber} onChange={(e) => set('identityNumber')(e.target.value)} required />
          </Field>
          <Field label="Téléphone" required>
            <input type="tel" value={form.phone} onChange={(e) => set('phone')(e.target.value)} required />
          </Field>
          <Field label="Adresse e-mail" required>
            <input type="email" value={form.email} onChange={(e) => set('email')(e.target.value)} required />
          </Field>
          <Field label="Message (facultatif)" full>
            <textarea value={form.message} onChange={(e) => set('message')(e.target.value)} rows={3} maxLength={1500} placeholder="Précisez votre besoin (superficie, nombre de parcelles, etc.)" />
          </Field>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Envoi…' : 'Envoyer ma demande et payer'}
          </button>
        </div>
      </form>

      <div className="callout">
        <h3>Besoin d’aide ?</h3>
        <p>
          Numéro vert : <strong>{settings.contact?.tollFree || '80 00 13 84'}</strong> ·
          Services commerciaux : <a href={`https://wa.me/${(settings.contact?.whatsapp || '22670702740').replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer">{settings.contact?.phoneCommercial || '+226 70 70 27 40'}</a> ·
          <Link to="/contact"> Nous écrire</Link>
        </p>
      </div>
    </ServiceShell>
  );
}

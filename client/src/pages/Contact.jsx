import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { api } from '../api.js';
import { PageHero, useTitle } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';

export default function Contact() {
  useTitle('Contact');
  const { settings } = useOutletContext();
  const contact = settings.contact || {};
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const whatsapp = (contact.whatsapp || '+22670702740').replace(/[^0-9]/g, '');

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setResult(null);
    setBusy(true);
    try {
      const data = await api('/api/contact', { method: 'POST', body: form });
      setResult(data);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Nous contacter"
        subtitle="Envoyez-nous un message via le formulaire. Si votre demande est urgente, utilisez directement les coordonnées ci-dessous."
        crumbs={[{ label: 'Contact' }]}
      />
      <section className="section">
        <div className="container">
          <div className="contact-grid">
            <form className="form-card" onSubmit={onSubmit}>
              {error && <div className="alert error">{error}</div>}
              {result && (
                <div className="alert success">
                  <strong>Message envoyé</strong>
                  {result.message}
                  <div><span className="ref">Référence : {result.reference}</span></div>
                </div>
              )}
              <h3>Formulaire de contact</h3>
              <p className="form-intro">Tous les champs marqués d’un astérisque sont obligatoires.</p>
              <div className="form-grid">
                <div className="field">
                  <label>Nom et prénom(s)<span className="req">*</span></label>
                  <input type="text" value={form.name} onChange={(e) => set('name')(e.target.value)} required maxLength={120} />
                </div>
                <div className="field">
                  <label>Adresse e-mail (facultatif)</label>
                  <input type="email" value={form.email} onChange={(e) => set('email')(e.target.value)} maxLength={160} />
                </div>
                <div className="field">
                  <label>Numéro de téléphone<span className="req">*</span></label>
                  <input type="tel" value={form.phone} onChange={(e) => set('phone')(e.target.value)} required placeholder="+226 ..." />
                </div>
                <div className="field">
                  <label>Votre sujet<span className="req">*</span></label>
                  <input type="text" value={form.subject} onChange={(e) => set('subject')(e.target.value)} required maxLength={150} />
                </div>
                <div className="field full">
                  <label>Votre message<span className="req">*</span></label>
                  <textarea rows={6} value={form.message} onChange={(e) => set('message')(e.target.value)} required maxLength={4000} />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer le message'}</button>
              </div>
            </form>

            <aside>
              <div className="form-card" style={{ marginBottom: 22 }}>
                <h3>Nos contacts</h3>
                <p className="form-intro">Envoyez un message via le formulaire. Si votre demande est urgente, veuillez utiliser les coordonnées ci-dessous.</p>
                <ul className="contact-list">
                  <li>
                    <span className="contact-ico"><Icon name="map-pin" size={19} /></span>
                    <div>
                      <strong>Adresse</strong>
                      <span>{contact.address || '9F4M+X6Q, Av. Kwame Nkrumah, Koulouba, Ouagadougou'}</span>
                    </div>
                  </li>
                  <li>
                    <span className="contact-ico"><Icon name="phone" size={19} /></span>
                    <div>
                      <strong>Téléphones</strong>
                      <a href={`tel:${(contact.phoneMain || '+22625301773').replace(/\s/g, '')}`}>{contact.phoneMain || '+226 25 30 17 73'}</a>
                      {' / '}
                      <a href={`tel:${(contact.phoneAlt || '+22625301774').replace(/\s/g, '')}`}>{contact.phoneAlt || '+226 25 30 17 74'}</a>
                      <br />
                      <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">WhatsApp : {contact.phoneCommercial || '+226 70 70 27 40'}</a>
                    </div>
                  </li>
                  <li>
                    <span className="contact-ico"><Icon name="phone-call" size={19} /></span>
                    <div>
                      <strong>Numéro vert</strong>
                      <span>{contact.tollFree || '80 00 13 84'}</span>
                    </div>
                  </li>
                  <li>
                    <span className="contact-ico"><Icon name="mail" size={19} /></span>
                    <div>
                      <strong>E-mail</strong>
                      <a href={`mailto:${contact.email || 'sonatur@sonatur.bf'}`}>{contact.email || 'sonatur@sonatur.bf'}</a>
                      {contact.emailAlt && (<><br /><a href={`mailto:${contact.emailAlt}`}>{contact.emailAlt}</a></>)}
                    </div>
                  </li>
                  <li>
                    <span className="contact-ico"><Icon name="clock" size={19} /></span>
                    <div>
                      <strong>Horaires d’ouverture</strong>
                      <span>{contact.hours || 'Lundi au vendredi : 08h00 - 16h00'}</span>
                    </div>
                  </li>
                </ul>
                {contact.mapUrl && (
                  <a className="btn btn-outline btn-sm" href={contact.mapUrl} target="_blank" rel="noreferrer">Itinéraire Google Maps <Icon name="external-link" size={15} /></a>
                )}
              </div>
              {contact.mapEmbed && (
                <iframe className="map-frame" src={contact.mapEmbed} title="Localisation de la SONATUR" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
              )}
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}

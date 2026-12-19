import { useState } from 'react';
import { adminApi } from '../api.js';
import Icon from '../components/icons.jsx';

export default function ImageInput({ value, onChange, accept = 'image/*', hint }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isPdf = /\.pdf($|\?)/i.test(value || '');

  async function upload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setBusy(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const data = await adminApi('/upload', { method: 'POST', body: fd });
      onChange(data.url);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input type="text" value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="URL du fichier (Cloudinary ou locale)" style={{ flex: 1, padding: '11px 13px', border: '1px solid #cdd9d1', borderRadius: 10, background: '#fbfdfb', fontSize: '0.9rem' }} />
        <label className="btn btn-outline btn-sm" style={{ margin: 0, cursor: 'pointer', whiteSpace: 'nowrap' }}>
          {busy ? 'Envoi…' : 'Téléverser'}
          <input type="file" accept={accept} onChange={upload} style={{ display: 'none' }} disabled={busy} />
        </label>
      </div>
      {error && <div className="hint" style={{ color: 'var(--danger)', marginTop: 6 }}>{error}</div>}
      {value && (
        <div className="image-preview">
          {isPdf ? (
            <a href={value} target="_blank" rel="noreferrer" style={{ display: 'block', padding: '14px', fontSize: '0.85rem' }}><Icon name="file-text" size={16} /> Ouvrir le PDF</a>
          ) : (
            <img src={value} alt="Aperçu" />
          )}
        </div>
      )}
      {hint && <div className="hint" style={{ color: 'var(--muted)', fontSize: '0.8rem', marginTop: 6 }}>{hint}</div>}
    </div>
  );
}

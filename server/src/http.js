export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

export function notFound(req, res) {
  res.status(404).json({ error: 'Ressource introuvable.' });
}

// Gestionnaire d'erreurs Express : renvoie toujours du JSON lisible.
export function errorHandler(err, req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }
  if (err?.code === '23505') {
    return res.status(409).json({ error: 'Cette valeur existe deja (doublon).' });
  }
  if (err?.code === '23503') {
    return res.status(400).json({ error: 'Reference liee invalide.' });
  }
  if (err?.code === '22P02') {
    return res.status(400).json({ error: 'Identifiant invalide.' });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Fichier ou requete trop volumineux.' });
  }
  if (err?.name === 'MulterError') {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Fichier trop volumineux (5 Mo maximum).' : 'Televersement de fichier invalide.';
    return res.status(400).json({ error: message });
  }
  if (err instanceof SyntaxError && err.status === 400) {
    return res.status(400).json({ error: 'Corps de requete JSON invalide.' });
  }
  console.error('[api] erreur non geree :', err);
  return res.status(500).json({ error: 'Erreur interne du serveur.' });
}

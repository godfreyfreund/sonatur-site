import crypto from 'node:crypto';
import { query, withTransaction } from './db.js';
import { HttpError } from './http.js';
import { generateReference } from './validate.js';
import {
  DEFAULT_PAYMENT_SETTINGS,
  PAYMENT_MASK,
} from './payment-defaults.js';

export const PAYMENT_STATUSES = ['En attente', 'À confirmer', 'Payé', 'Échoué', 'Remboursé', 'Annulé'];
export const PAYMENT_CATEGORIES = ['card', 'paypal', 'mobile_money', 'transfer', 'cash', 'other'];
export const PAYMENT_PROVIDERS = ['manual', 'link', 'stripe', 'paypal'];

const STRIPE_ZERO_DECIMAL = new Set([
  'BIF', 'CLP', 'DJF', 'GNF', 'JPY', 'KMF', 'KRW', 'MGA', 'PYG', 'RWF', 'UGX', 'VND', 'VUV', 'XAF', 'XOF', 'XPF',
]);

export function mergePaymentSettings(raw) {
  const value = raw && typeof raw === 'object' ? raw : {};
  return {
    ...DEFAULT_PAYMENT_SETTINGS,
    ...value,
    stripe: { ...DEFAULT_PAYMENT_SETTINGS.stripe, ...(value.stripe || {}) },
    paypal: { ...DEFAULT_PAYMENT_SETTINGS.paypal, ...(value.paypal || {}) },
    telegram: { ...DEFAULT_PAYMENT_SETTINGS.telegram, ...(value.telegram || {}) },
  };
}

export async function getPaymentSettings() {
  const { rows } = await query("SELECT value FROM settings WHERE key = 'payments'");
  return mergePaymentSettings(rows[0]?.value);
}

function boundedString(value, label, { max = 255, required = true } = {}) {
  const v = typeof value === 'string' ? value.trim() : '';
  if (required && !v) throw new HttpError(400, `Le champ « ${label} » est obligatoire.`);
  if (v.length > max) throw new HttpError(400, `Le champ « ${label} » ne doit pas dépasser ${max} caractères.`);
  return v;
}

function positiveNumber(value, label, { integer = false } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) throw new HttpError(400, `Le champ « ${label} » doit être un nombre strictement positif.`);
  if (integer && !Number.isInteger(n)) throw new HttpError(400, `Le champ « ${label} » doit être un nombre entier.`);
  return n;
}

function nextSecret(incoming, existing) {
  const value = typeof incoming === 'string' ? incoming.trim() : '';
  if (!value || value === PAYMENT_MASK) return existing || '';
  return value.slice(0, 500);
}

// Delai de paiement : le chrono demarre a la creation du paiement (clic sur « Payer »).
export function paymentTimeoutMinutes(settings) {
  const n = Number(settings?.paymentTimeoutMinutes);
  return Number.isFinite(n) && n > 0 ? n : 10;
}

export function paymentExpiresAt(payment, settings) {
  const created = payment?.created_at ? new Date(payment.created_at).getTime() : Date.now();
  return new Date(created + paymentTimeoutMinutes(settings) * 60000).toISOString();
}

export function isPaymentExpired(payment, settings) {
  if (!payment) return false;
  if (!['En attente', 'Échoué'].includes(payment.status)) return false;
  return Date.now() > new Date(paymentExpiresAt(payment, settings)).getTime();
}

// Valide et fusionne les parametres recus depuis l'admin.
// Un secret masque ou vide conserve la valeur deja enregistree.
export function sanitizePaymentSettings(input, existingRaw) {
  const existing = mergePaymentSettings(existingRaw);
  const body = input && typeof input === 'object' ? input : {};
  const currency = boundedString(body.currency || existing.currency, 'Devise', { max: 3 }).toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) throw new HttpError(400, 'Le code devise doit contenir 3 lettres (ex. XOF).');
  const paypalMode = ['sandbox', 'live'].includes(body.paypal?.mode) ? body.paypal.mode : existing.paypal.mode;
  const depositAmount = positiveNumber(body.depositAmount ?? existing.depositAmount, 'Montant à régler');
  return {
    depositLabel: boundedString(body.depositLabel ?? existing.depositLabel, 'Libellé du montant', { max: 120 }),
    depositAmount: Math.round(depositAmount * 100) / 100,
    currency,
    currencyLabel: boundedString(body.currencyLabel ?? existing.currencyLabel, 'Libellé de la devise', { max: 20 }),
    depositNote: boundedString(body.depositNote ?? existing.depositNote ?? '', 'Note sur le montant', { max: 1500, required: false }),
    confirmationMessage: boundedString(body.confirmationMessage ?? existing.confirmationMessage ?? '', 'Message de confirmation', { max: 1500, required: false }),
    methodsLayout: ['grid', 'list'].includes(body.methodsLayout) ? body.methodsLayout : existing.methodsLayout,
    methodsColumns: [1, 2, 3].includes(Number(body.methodsColumns)) ? Number(body.methodsColumns) : existing.methodsColumns,
    paymentTimeoutMinutes: [1, 2, 3, 5, 10, 15, 20, 30, 45, 60].includes(Number(body.paymentTimeoutMinutes))
      ? Number(body.paymentTimeoutMinutes)
      : existing.paymentTimeoutMinutes,
    stripe: {
      secretKey: nextSecret(body.stripe?.secretKey, existing.stripe.secretKey),
      webhookSecret: nextSecret(body.stripe?.webhookSecret, existing.stripe.webhookSecret),
    },
    paypal: {
      clientId: boundedString(body.paypal?.clientId ?? existing.paypal.clientId ?? '', 'Client ID PayPal', { max: 300, required: false }),
      clientSecret: nextSecret(body.paypal?.clientSecret, existing.paypal.clientSecret),
      mode: paypalMode,
      eurRate: positiveNumber(body.paypal?.eurRate ?? existing.paypal.eurRate, 'Taux de conversion EUR', { integer: false }),
    },
    telegram: {
      botToken: nextSecret(body.telegram?.botToken, existing.telegram.botToken),
      chatId: boundedString(body.telegram?.chatId ?? existing.telegram.chatId ?? '', 'Chat ID Telegram', { max: 60, required: false }),
    },
  };
}

export function maskPaymentSettings(settingsRaw) {
  const settings = mergePaymentSettings(settingsRaw);
  return {
    ...settings,
    stripe: {
      ...settings.stripe,
      secretKey: settings.stripe.secretKey ? PAYMENT_MASK : '',
      webhookSecret: settings.stripe.webhookSecret ? PAYMENT_MASK : '',
    },
    paypal: {
      ...settings.paypal,
      clientSecret: settings.paypal.clientSecret ? PAYMENT_MASK : '',
    },
    telegram: {
      ...settings.telegram,
      botToken: settings.telegram.botToken ? PAYMENT_MASK : '',
    },
  };
}

export function formatAmount(amount, settings) {
  return `${Number(amount || 0).toLocaleString('fr-FR')} ${settings.currencyLabel}`;
}

export function computeDepositAmount(settings) {
  const amount = Number(settings.depositAmount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new HttpError(503, "Le montant de souscription n'est pas configuré. Contactez nos services.");
  }
  return amount;
}

export function isProviderReady(method, settings) {
  if (!method) return false;
  // Carte bancaire : Stripe Checkout si la cle est configuree, sinon formulaire integre de demonstration.
  if (method.provider === 'stripe') return true;
  if (method.provider === 'paypal') return Boolean(settings.paypal?.clientId && settings.paypal?.clientSecret);
  if (method.provider === 'link') return /^https?:\/\//i.test(method.payment_link || '');
  return true;
}

// Formulaire carte integre (demonstration) : moyen de categorie carte, manuel ou Stripe sans cle.
export function isCardDemoMethod(method, settings) {
  if (!method || method.category !== 'card') return false;
  if (method.provider === 'manual') return true;
  return method.provider === 'stripe' && !settings?.stripe?.secretKey;
}

export function providerNotReadyMessage(method) {
  if (method?.provider === 'stripe') return "Le paiement par carte bancaire n'est pas encore activé. Un administrateur doit renseigner la clé Stripe dans l'espace d'administration.";
  if (method?.provider === 'paypal') return "Le paiement PayPal n'est pas encore activé. Un administrateur doit renseigner les identifiants PayPal dans l'espace d'administration.";
  if (method?.provider === 'link') return "Le lien de paiement de ce moyen n'est pas configuré.";
  return "Ce moyen de paiement n'est pas disponible pour le moment.";
}

export function publicMethod(method, settings) {
  return {
    code: method.code,
    name: method.name,
    category: method.category,
    provider: method.provider,
    description: method.description || '',
    instructions: method.instructions || '',
    account_label: method.account_label || '',
    account_number: method.account_number || '',
    logo_url: method.logo_url || '',
    brand_color: method.brand_color || '',
    icon: method.icon || '',
    sort: Number(method.sort || 0),
    demo: isCardDemoMethod(method, settings),
    available: isProviderReady(method, settings),
  };
}

export async function getPublicPaymentOptions() {
  const settings = await getPaymentSettings();
  const amount = computeDepositAmount(settings);
  const { rows } = await query('SELECT * FROM payment_methods WHERE enabled = TRUE ORDER BY sort, id');
  return {
    depositLabel: settings.depositLabel,
    depositAmount: amount,
    amountFormatted: formatAmount(amount, settings),
    currency: settings.currency,
    currencyLabel: settings.currencyLabel,
    depositNote: settings.depositNote,
    confirmationMessage: settings.confirmationMessage,
    methodsLayout: settings.methodsLayout || 'grid',
    methodsColumns: Number(settings.methodsColumns) || 2,
    methods: rows.map((m) => publicMethod(m, settings)),
  };
}

function normalizePaymentRow(row) {
  if (!row) return null;
  return { ...row, amount: Number(row.amount) };
}

async function fetchPaymentByReference(reference) {
  const { rows } = await query('SELECT * FROM payments WHERE reference = $1', [reference]);
  return normalizePaymentRow(rows[0]);
}

async function fetchPaymentById(id) {
  const { rows } = await query('SELECT * FROM payments WHERE id = $1', [id]);
  return normalizePaymentRow(rows[0]);
}

async function fetchRequest(requestId) {
  const { rows } = await query('SELECT * FROM requests WHERE id = $1', [requestId]);
  return rows[0] || null;
}

async function siteNameFor(code) {
  if (!code) return null;
  if (code === 'DAFRA') return 'Résidences DAFRA — Bindougousso, Bobo-Dioulasso';
  const { rows } = await query('SELECT name FROM sites WHERE code = $1', [code]);
  return rows[0]?.name || code;
}

// Representation publique d'un paiement (sans note interne ni secret).
export async function publicPayment(payment, settingsOverride) {
  if (!payment) return null;
  const settings = settingsOverride || await getPaymentSettings();
  const request = await fetchRequest(payment.request_id);
  const { rows: methodRows } = payment.method_id
    ? await query('SELECT * FROM payment_methods WHERE id = $1', [payment.method_id])
    : { rows: [] };
  const method = methodRows[0] || null;
  const snapshot = payment.details?.method || {};
  const data = request?.data || {};
  const siteName = await siteNameFor(data.site);
  const publicMethodInfo = {
    code: method?.code || payment.method_code,
    name: method?.name || payment.method_name,
    category: method?.category || snapshot.category || 'other',
    provider: payment.provider,
    description: method?.description || snapshot.description || '',
    instructions: method?.instructions || snapshot.instructions || '',
    account_label: method?.account_label || snapshot.account_label || '',
    account_number: method?.account_number || snapshot.account_number || '',
    logo_url: method?.logo_url || snapshot.logo_url || '',
    brand_color: method?.brand_color || snapshot.brand_color || '',
    icon: method?.icon || snapshot.icon || '',
    available: method ? isProviderReady(method, settings) : false,
  };
  const details = payment.details || {};
  const isCardCategory = (method?.category || snapshot.category) === 'card';
  const cardDemo = isCardCategory && (
    payment.provider === 'manual' || (payment.provider === 'stripe' && !settings.stripe?.secretKey)
  );
  return {
    reference: payment.reference,
    status: payment.status,
    amount: Number(payment.amount),
    amount_formatted: formatAmount(payment.amount, settings),
    card_demo: cardDemo,
    expires_at: paymentExpiresAt(payment, settings),
    expired: isPaymentExpired(payment, settings),
    timeout_minutes: paymentTimeoutMinutes(settings),
    currency: payment.currency,
    currency_label: settings.currencyLabel,
    method_code: payment.method_code,
    method_name: payment.method_name,
    provider: payment.provider,
    method: publicMethodInfo,
    checkout_url: payment.status === 'Payé' ? null : payment.checkout_url || null,
    payer_reference: payment.payer_reference || '',
    payer_phone: payment.payer_phone || '',
    proof_url: payment.proof_url || '',
    created_at: payment.created_at,
    updated_at: payment.updated_at,
    paid_at: payment.paid_at,
    deposit_label: settings.depositLabel,
    deposit_note: settings.depositNote,
    confirmation_message: settings.confirmationMessage,
    details: {
      charged_amount: details.charged_amount || null,
      charged_currency: details.charged_currency || null,
      eur_rate: details.eur_rate || null,
      paypal_mode: details.paypal_mode || null,
      test_mode: Boolean(details.test_mode),
    },
    request: request ? {
      reference: request.reference,
      status: request.status,
      productType: data.productType || '',
      parcelType: data.parcelType || '',
      parcelPrice: Number(data.parcelPrice || 0),
      productPrice: Number(data.productPrice || 0),
      parcelTitle: data.parcelTitle || '',
      parcelId: data.parcelId || null,
      site: data.site || '',
      site_name: siteName || data.site || '',
      lastName: data.lastName || '',
      firstName: data.firstName || '',
      email: data.email || '',
      phone: data.phone || '',
    } : null,
  };
}

async function generatePaymentReference() {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const reference = generateReference('PAY');
    const { rows } = await query('SELECT 1 FROM payments WHERE reference = $1', [reference]);
    if (rows.length === 0) return reference;
  }
  throw new Error('Impossible de générer une référence de paiement unique.');
}

// Cree un paiement pour une demande de souscription et annule les tentatives encore ouvertes.
export async function createSubscriptionPayment({ requestReference, methodCode }) {
  const { rows: requestRows } = await query(
    "SELECT * FROM requests WHERE upper(reference) = upper($1) AND type = 'souscription'",
    [requestReference],
  );
  const request = requestRows[0];
  if (!request) throw new HttpError(404, 'Demande de souscription introuvable.');
  const settings = await getPaymentSettings();
  const parcelPrice = Number(request.data?.parcelPrice || 0);
  const amount = (parcelPrice > 0) ? parcelPrice : computeDepositAmount(settings);
  const { rows: methodRows } = await query('SELECT * FROM payment_methods WHERE code = $1', [methodCode]);
  const method = methodRows[0];
  if (!method || !method.enabled) throw new HttpError(400, "Ce moyen de paiement n'est pas disponible.");
  if (!isProviderReady(method, settings)) throw new HttpError(400, providerNotReadyMessage(method));

  const { rows: paidRows } = await query(
    "SELECT reference FROM payments WHERE request_id = $1 AND status = 'Payé' LIMIT 1",
    [request.id],
  );
  if (paidRows[0]) throw new HttpError(409, 'Cette demande de souscription est déjà réglée.');

  const { rows: verifyingRows } = await query(
    "SELECT reference FROM payments WHERE request_id = $1 AND status = 'À confirmer' LIMIT 1",
    [request.id],
  );
  if (verifyingRows[0]) {
    throw new HttpError(409, "Un paiement est déjà en cours de vérification pour cette demande. Consultez votre référence de paiement ou contactez nos services.");
  }

  await query(
    "UPDATE payments SET status = 'Annulé', updated_at = now() WHERE request_id = $1 AND status IN ('En attente', 'Échoué')",
    [request.id],
  );

  const reference = await generatePaymentReference();
  const     snapshot = {
    method: {
      category: method.category,
      description: method.description || '',
      instructions: method.instructions || '',
      account_label: method.account_label || '',
      account_number: method.account_number || '',
      logo_url: method.logo_url || '',
      brand_color: method.brand_color || '',
      icon: method.icon || '',
    },
  };
  const { rows } = await query(
    `INSERT INTO payments (reference, request_id, method_id, method_code, method_name, provider, amount, currency, status, details)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'En attente', $9::jsonb)
     RETURNING *`,
    [reference, request.id, method.id, method.code, method.name, method.provider, amount, settings.currency, JSON.stringify(snapshot)],
  );
  return publicPayment(normalizePaymentRow(rows[0]), settings);
}

// ------------------------- Fournisseurs en ligne -------------------------

function stripeApiBase() {
  return (process.env.STRIPE_API_BASE || 'https://api.stripe.com/v1').replace(/\/$/, '');
}

function paypalApiBase(settings) {
  const envBase = process.env.PAYPAL_API_BASE;
  if (envBase) return envBase.replace(/\/$/, '');
  return settings.paypal.mode === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
}

export function siteBaseUrl(req) {
  const configured = process.env.PUBLIC_SITE_URL || '';
  if (configured) return configured.replace(/\/$/, '');
  if (req) {
    // En developpement, le front (Vite) et l'API sont sur deux ports : l'en-tete Origin
    // indique l'adresse du front. En production, les deux partagent la meme origine.
    const origin = req.get('origin');
    if (origin && /^https?:\/\//i.test(origin)) return origin.replace(/\/$/, '');
    return `${req.protocol}://${req.get('host')}`;
  }
  return 'http://localhost:4000';
}

async function providerError(res, fallback) {
  const text = await res.text();
  let message = '';
  try {
    const data = JSON.parse(text);
    message = data?.error?.message || data?.message || data?.error_description || data?.name || '';
  } catch {
    message = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 240);
  }
  if (!message) message = fallback;
  return message;
}

function stripeFormValue(amount, currency) {
  const code = String(currency || 'XOF').toUpperCase();
  if (STRIPE_ZERO_DECIMAL.has(code)) return String(Math.round(Number(amount)));
  return String(Math.round(Number(amount) * 100));
}

async function stripeRequest(settings, apiPath, { method = 'GET', form, idempotencyKey } = {}) {
  const headers = {
    Authorization: `Bearer ${settings.stripe.secretKey}`,
    Accept: 'application/json',
  };
  if (form) headers['Content-Type'] = 'application/x-www-form-urlencoded';
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  let res;
  try {
    res = await fetch(`${stripeApiBase()}${apiPath}`, {
      method,
      headers,
      body: form ? new URLSearchParams(form).toString() : undefined,
      signal: AbortSignal.timeout(25_000),
    });
  } catch (err) {
    console.error('[paiement] erreur reseau Stripe :', err.message);
    throw new HttpError(502, 'Impossible de joindre le service de paiement Stripe. Réessayez dans un instant.');
  }
  if (!res.ok) {
    const message = await providerError(res, 'Stripe a refusé la demande.');
    console.error('[paiement] erreur Stripe :', res.status, message);
    throw new HttpError(502, `Le service de paiement a refusé la demande : ${message}`);
  }
  return res.json();
}

function subscriptionLabel(settings, requestData) {
  const item = [requestData.productType, requestData.parcelType].filter(Boolean).join(' · ') || 'Souscription';
  return `${settings.depositLabel} — ${item}`;
}

async function createStripeCheckout(payment, settings, requestData, baseUrl) {
  if (!settings.stripe.secretKey) throw new HttpError(400, providerNotReadyMessage({ provider: 'stripe' }));
  const label = subscriptionLabel(settings, requestData);
  const form = {
    mode: 'payment',
    success_url: `${baseUrl}/services/souscription?paiement=${encodeURIComponent(payment.reference)}&retour=1`,
    cancel_url: `${baseUrl}/services/souscription?paiement=${encodeURIComponent(payment.reference)}&annule=1`,
    client_reference_id: payment.reference,
    'metadata[payment_id]': String(payment.id),
    'metadata[payment_reference]': payment.reference,
    'metadata[request_reference]': requestData.requestReference || '',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': String(settings.currency).toLowerCase(),
    'line_items[0][price_data][unit_amount]': stripeFormValue(payment.amount, settings.currency),
    'line_items[0][price_data][product_data][name]': label.slice(0, 250),
    'line_items[0][price_data][product_data][description]': `Demande de souscription ${requestData.requestReference || ''}`.trim().slice(0, 250),
  };
  if (requestData.email) form.customer_email = requestData.email;
  const session = await stripeRequest(settings, '/checkout/sessions', {
    method: 'POST',
    form,
    idempotencyKey: `checkout-${payment.reference}-${Math.floor(Date.now() / 60000)}`,
  });
  if (!session.url || !session.id) throw new HttpError(502, 'Stripe n’a pas renvoyé de lien de paiement.');
  return {
    checkoutUrl: session.url,
    providerRef: session.id,
    details: { currency: settings.currency, stripe_session_id: session.id },
  };
}

async function verifyStripePayment(payment, settings) {
  if (!settings.stripe.secretKey) throw new HttpError(400, providerNotReadyMessage({ provider: 'stripe' }));
  if (!payment.provider_ref) throw new HttpError(400, "Aucun paiement Stripe n'a été initié pour cette référence.");
  const session = await stripeRequest(settings, `/checkout/sessions/${encodeURIComponent(payment.provider_ref)}`);
  if (session.metadata?.payment_id && String(session.metadata.payment_id) !== String(payment.id)) {
    throw new HttpError(400, 'La session de paiement ne correspond pas à cette demande.');
  }
  if (session.payment_status === 'paid') {
    return {
      paid: true,
      details: {
        provider: 'stripe',
        stripe_session_id: session.id,
        payment_intent: session.payment_intent || null,
        amount_total: session.amount_total ?? null,
        currency: session.currency || settings.currency,
        provider_paid_at: new Date().toISOString(),
      },
    };
  }
  return {
    paid: false,
    message: session.status === 'expired'
      ? 'La session de paiement Stripe a expiré. Relancez le paiement.'
      : "Le paiement n'est pas encore confirmé par Stripe.",
  };
}

async function paypalAccessToken(settings) {
  const { clientId, clientSecret, mode } = settings.paypal;
  if (!clientId || !clientSecret) throw new HttpError(400, providerNotReadyMessage({ provider: 'paypal' }));
  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  let res;
  try {
    res = await fetch(`${paypalApiBase(settings)}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: 'grant_type=client_credentials',
      signal: AbortSignal.timeout(25_000),
    });
  } catch (err) {
    console.error('[paiement] erreur reseau PayPal (token) :', err.message);
    throw new HttpError(502, 'Impossible de joindre PayPal. Réessayez dans un instant.');
  }
  if (!res.ok) {
    const message = await providerError(res, 'Identifiants PayPal refusés.');
    console.error(`[paiement] erreur PayPal token (${mode}) :`, res.status, message);
    throw new HttpError(502, `PayPal a refusé la demande : ${message}`);
  }
  const data = await res.json();
  if (!data.access_token) throw new HttpError(502, "PayPal n'a pas renvoyé de jeton d'accès.");
  return data.access_token;
}

async function paypalRequest(settings, apiPath, { method = 'GET', token, body, headers = {} } = {}) {
  let res;
  try {
    res = await fetch(`${paypalApiBase(settings)}${apiPath}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(25_000),
    });
  } catch (err) {
    console.error('[paiement] erreur reseau PayPal :', err.message);
    throw new HttpError(502, 'Impossible de joindre PayPal. Réessayez dans un instant.');
  }
  return res;
}

async function createPayPalCheckout(payment, settings, requestData, baseUrl) {
  const token = await paypalAccessToken(settings);
  const rate = Number(settings.paypal.eurRate) || 655.957;
  const eurAmount = Math.max(0.01, Math.round((Number(payment.amount) / rate) * 100) / 100).toFixed(2);
  const orderBody = {
    intent: 'CAPTURE',
    purchase_units: [
      {
        reference_id: payment.reference,
        custom_id: String(payment.id),
        invoice_id: payment.reference,
        description: `${subscriptionLabel(settings, requestData)} (${payment.reference})`.slice(0, 127),
        amount: { currency_code: 'EUR', value: eurAmount },
      },
    ],
    application_context: {
      brand_name: 'SONATUR',
      landing_page: 'LOGIN',
      user_action: 'PAY_NOW',
      shipping_preference: 'NO_SHIPPING',
      return_url: `${baseUrl}/services/souscription?paiement=${encodeURIComponent(payment.reference)}&retour=1`,
      cancel_url: `${baseUrl}/services/souscription?paiement=${encodeURIComponent(payment.reference)}&annule=1`,
    },
  };
  const res = await paypalRequest(settings, '/v2/checkout/orders', {
    method: 'POST',
    token,
    body: orderBody,
    headers: { 'PayPal-Request-Id': `create-${payment.reference}-${Math.floor(Date.now() / 60000)}` },
  });
  if (!res.ok) {
    const message = await providerError(res, 'PayPal a refusé la création de la commande.');
    console.error('[paiement] erreur PayPal creation :', res.status, message);
    throw new HttpError(502, `PayPal a refusé la demande : ${message}`);
  }
  const order = await res.json();
  const links = Array.isArray(order.links) ? order.links : [];
  const approve = links.find((l) => l.rel === 'approve' || l.rel === 'payer-action');
  if (!order.id || !approve?.href) throw new HttpError(502, "PayPal n'a pas renvoyé de lien de paiement.");
  return {
    checkoutUrl: approve.href,
    providerRef: order.id,
    details: {
      provider: 'paypal',
      charged_amount: Number(eurAmount),
      charged_currency: 'EUR',
      eur_rate: rate,
      paypal_mode: settings.paypal.mode,
      paypal_order_id: order.id,
    },
  };
}

async function verifyPayPalPayment(payment, settings) {
  if (!settings.paypal.clientId || !settings.paypal.clientSecret) {
    throw new HttpError(400, providerNotReadyMessage({ provider: 'paypal' }));
  }
  if (!payment.provider_ref) throw new HttpError(400, "Aucun paiement PayPal n'a été initié pour cette référence.");
  const token = await paypalAccessToken(settings);
  const orderId = encodeURIComponent(payment.provider_ref);
  const captureRes = await paypalRequest(settings, `/v2/checkout/orders/${orderId}/capture`, {
    method: 'POST',
    token,
    body: {},
    headers: { 'PayPal-Request-Id': `capture-${payment.reference}` },
  });
  if (captureRes.ok) {
    const capture = await captureRes.json();
    const unit = capture.purchase_units?.[0];
    const captureData = unit?.payments?.captures?.[0];
    if (capture.status === 'COMPLETED') {
      return {
        paid: true,
        details: {
          provider: 'paypal',
          paypal_order_id: capture.id || payment.provider_ref,
          paypal_capture_id: captureData?.id || null,
          charged_amount: captureData?.amount?.value ? Number(captureData.amount.value) : payment.details?.charged_amount || null,
          charged_currency: captureData?.amount?.currency_code || 'EUR',
          provider_paid_at: new Date().toISOString(),
        },
      };
    }
    return { paid: false, message: `Paiement PayPal non finalisé (statut : ${capture.status || 'inconnu'}).` };
  }

  let errorCode = '';
  let errorMessage = '';
  try {
    const data = await captureRes.json();
    errorCode = data?.details?.[0]?.issue || '';
    errorMessage = data?.details?.[0]?.description || data?.message || '';
  } catch { /* reponse vide */ }

  if (errorCode === 'ORDER_ALREADY_CAPTURED') {
    const orderRes = await paypalRequest(settings, `/v2/checkout/orders/${orderId}`, { token });
    if (orderRes.ok) {
      const order = await orderRes.json();
      if (order.status === 'COMPLETED') {
        return {
          paid: true,
          details: {
            provider: 'paypal',
            paypal_order_id: order.id || payment.provider_ref,
            charged_amount: payment.details?.charged_amount || null,
            charged_currency: payment.details?.charged_currency || 'EUR',
            provider_paid_at: new Date().toISOString(),
          },
        };
      }
    }
  }

  if (captureRes.status === 422 || captureRes.status === 400) {
    console.error('[paiement] PayPal non capture :', captureRes.status, errorCode, errorMessage);
    return {
      paid: false,
      message: "Le paiement PayPal n'est pas encore validé. Terminez le paiement dans PayPal puis réessayez.",
    };
  }
  console.error('[paiement] erreur PayPal capture :', captureRes.status, errorCode, errorMessage);
  throw new HttpError(502, `PayPal a refusé la vérification du paiement : ${errorMessage || 'erreur inconnue'}`);
}

function buildLinkUrl(template, payment, settings) {
  const raw = String(template || '').trim();
  if (!/^https?:\/\//i.test(raw)) throw new HttpError(400, providerNotReadyMessage({ provider: 'link' }));
  const rate = Number(settings.paypal.eurRate) || 655.957;
  const url = raw
    .replaceAll('{reference}', encodeURIComponent(payment.reference))
    .replaceAll('{amount}', encodeURIComponent(String(payment.amount)))
    .replaceAll('{amount_eur}', encodeURIComponent((Number(payment.amount) / rate).toFixed(2)));
  return url;
}

// Initialise (ou relance) le paiement en ligne et renvoie l'URL de redirection.
export async function startPaymentCheckout(reference, req) {
  const payment = await fetchPaymentByReference(reference);
  if (!payment) throw new HttpError(404, 'Paiement introuvable.');
  if (payment.status === 'Payé') throw new HttpError(409, 'Ce paiement est déjà réglé.');
  if (!['En attente', 'Échoué'].includes(payment.status)) {
    throw new HttpError(409, "Ce paiement n'est plus en attente de règlement.");
  }
  const { rows: methodRows } = payment.method_id
    ? await query('SELECT * FROM payment_methods WHERE id = $1', [payment.method_id])
    : { rows: [] };
  const method = methodRows[0];
  if (!method || !method.enabled) throw new HttpError(400, "Ce moyen de paiement n'est plus disponible.");
  const settings = await getPaymentSettings();
  if (!isProviderReady(method, settings)) throw new HttpError(400, providerNotReadyMessage(method));
  if (isPaymentExpired(payment, settings)) {
    throw new HttpError(409, 'Le délai de paiement est expiré. Relancez le paiement pour obtenir une nouvelle référence.');
  }
  const request = await fetchRequest(payment.request_id);
  const requestData = { ...(request?.data || {}), requestReference: request?.reference || '' };
  const baseUrl = siteBaseUrl(req);

  let result;
  if (payment.provider === 'stripe' && settings.stripe?.secretKey) {
    result = await createStripeCheckout(payment, settings, requestData, baseUrl);
  } else if (payment.provider === 'paypal') {
    result = await createPayPalCheckout(payment, settings, requestData, baseUrl);
  } else if (payment.provider === 'link') {
    result = { checkoutUrl: buildLinkUrl(method.payment_link, payment, settings), providerRef: null, details: {} };
  } else {
    result = { checkoutUrl: null, providerRef: null, details: {} };
  }

  const mergedDetails = { ...(payment.details || {}), ...(result.details || {}) };
  const { rows } = await query(
    `UPDATE payments SET provider_ref = COALESCE($1, provider_ref), checkout_url = $2,
       details = $3::jsonb, status = 'En attente', updated_at = now()
     WHERE id = $4 RETURNING *`,
    [result.providerRef, result.checkoutUrl, JSON.stringify(mergedDetails), payment.id],
  );
  return publicPayment(normalizePaymentRow(rows[0]), settings);
}

export async function markPaymentPaid(paymentId, extraDetails = {}) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE payments
       SET status = 'Payé', paid_at = COALESCE(paid_at, now()),
           details = details || $1::jsonb, updated_at = now()
       WHERE id = $2 RETURNING *`,
      [JSON.stringify(extraDetails), paymentId],
    );
    const payment = normalizePaymentRow(rows[0]);
    if (!payment) return null;
    await client.query(
      "UPDATE requests SET status = 'En cours', updated_at = now() WHERE id = $1 AND type = 'souscription' AND status = 'Nouvelle'",
      [payment.request_id],
    );
    return payment;
  });
}

// Verifie aupres du fournisseur (Stripe/PayPal) et encaisse si le paiement est valide.
export async function confirmOnlinePayment(reference) {
  const payment = await fetchPaymentByReference(reference);
  if (!payment) throw new HttpError(404, 'Paiement introuvable.');
  if (payment.status === 'Payé') return { payment, alreadyPaid: true };
  if (!['stripe', 'paypal'].includes(payment.provider)) {
    throw new HttpError(400, "Ce moyen de paiement est vérifié par nos services, pas automatiquement.");
  }
  if (!['En attente', 'Échoué'].includes(payment.status)) {
    throw new HttpError(409, "Ce paiement n'est plus en attente de confirmation.");
  }
  const settings = await getPaymentSettings();
  const result = payment.provider === 'stripe'
    ? await verifyStripePayment(payment, settings)
    : await verifyPayPalPayment(payment, settings);
  if (!result.paid) throw new HttpError(409, result.message || "Le paiement n'est pas encore confirmé.");
  const updated = await markPaymentPaid(payment.id, result.details || {});
  return { payment: updated, alreadyPaid: false };
}

// ------------------------- Formulaire carte de demonstration (test) -------------------------

function digitsOnly(value) {
  return String(value ?? '').replace(/\D/g, '');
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
  return sum % 10 === 0;
}

function detectCardBrand(num) {
  if (/^4/.test(num)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(num)) return 'Mastercard';
  if (/^3[47]/.test(num)) return 'American Express';
  if (/^(6011|65|64[4-9])/.test(num)) return 'Discover';
  return 'Carte bancaire';
}

// Paiement par carte en mode demonstration/test (quand aucune cle Stripe n'est configuree).
// Ne marque JAMAIS le paiement comme paye : il passe « À confirmer » et l'admin le valide
// apres reception de la capture. Ne conserve jamais le numero complet ni le CVV.
export async function payWithTestCard(reference, payload = {}, options = {}) {
  const payment = await fetchPaymentByReference(reference);
  if (!payment) throw new HttpError(404, 'Paiement introuvable.');
  if (payment.status === 'Payé') throw new HttpError(409, 'Ce paiement est déjà réglé.');
  const settings = await getPaymentSettings();
  const snapshotCategory = payment.details?.method?.category;
  const allowedCardDemo = snapshotCategory === 'card' && (
    payment.provider === 'manual' || (payment.provider === 'stripe' && !settings.stripe?.secretKey)
  );
  if (!allowedCardDemo) {
    throw new HttpError(400, "Le formulaire carte n'est pas disponible pour ce moyen de paiement.");
  }
  if (!['En attente', 'Échoué'].includes(payment.status)) {
    throw new HttpError(409, "Ce paiement ne peut plus être réglé.");
  }
  if (isPaymentExpired(payment, settings)) {
    throw new HttpError(409, 'Le délai de paiement est expiré. Relancez le paiement pour obtenir une nouvelle référence.');
  }
  if (!options.proofUrl) {
    throw new HttpError(400, 'Joignez une capture (preuve) de paiement pour permettre la vérification.');
  }
  const number = digitsOnly(payload.number);
  const holder = String(payload.holder || '').trim();
  const cvv = digitsOnly(payload.cvv);
  const expMonth = Number(payload.expMonth);
  const expYear = Number(payload.expYear);
  if (holder.length < 2 || holder.length > 120) throw new HttpError(400, 'Indiquez le nom du titulaire de la carte.');
  if (number.length < 13 || number.length > 19 || !luhnValid(number)) throw new HttpError(400, 'Le numéro de carte est invalide.');
  if (!Number.isInteger(expMonth) || expMonth < 1 || expMonth > 12) throw new HttpError(400, "La date d'expiration est invalide.");
  if (!Number.isInteger(expYear) || expYear < 2000 || expYear > 2100) throw new HttpError(400, "La date d'expiration est invalide.");
  const now = new Date();
  if (expYear < now.getFullYear() || (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)) {
    throw new HttpError(400, 'Cette carte est expirée.');
  }
  if (cvv.length < 3 || cvv.length > 4) throw new HttpError(400, 'Le code de sécurité (CVV) est invalide.');
  const card = {
    brand: detectCardBrand(number),
    last4: number.slice(-4),
    exp_month: expMonth,
    exp_year: expYear,
    holder,
  };
  const details = {
    ...(payment.details || {}),
    test_mode: true,
    provider: 'card-demo',
    card,
    proof_submitted_at: new Date().toISOString(),
  };
  const { rows } = await query(
    `UPDATE payments SET status = 'À confirmer', proof_url = COALESCE($1, proof_url),
       details = $2::jsonb, updated_at = now()
     WHERE id = $3 RETURNING *`,
    [options.proofUrl, JSON.stringify(details), payment.id],
  );
  const updated = normalizePaymentRow(rows[0]);
  await sendTelegramProof(updated, settings, {
    payerReference: 'Paiement carte (mode test)',
    proofUrl: options.proofUrl,
  });
  return publicPayment(updated, settings);
}

// ------------------------- Notification Telegram -------------------------

async function sendTelegramProof(payment, settings, { payerReference, proofUrl }) {
  const tg = settings.telegram || {};
  if (!tg.botToken || !tg.chatId) return;
  try {
    const request = await fetchRequest(payment.request_id);
    const data = request?.data || {};
    const client = [data.firstName, data.lastName].filter(Boolean).join(' ');
    const produit = [data.productType, data.parcelType].filter(Boolean).join(' — ') || 'un produit SONATUR';
    const lines = [
      `Bonjour, je viens de souscrire à ${produit}.`,
      '',
      `Demande : ${request?.reference || '—'}`,
      `Paiement : ${payment.reference}`,
      `Montant : ${formatAmount(payment.amount, settings)}`,
      `Moyen : ${payment.method_name}`,
      `Client : ${client || '—'}${data.phone ? ` (${data.phone})` : ''}${data.email ? ` — ${data.email}` : ''}`,
      `Référence déclarée : ${payerReference}`,
    ];
    // Securite : on n'utilise jamais d'URL fournie par le client. Seule une preuve
    // hebergee en HTTPS (Cloudinary) est jointe ; sinon on renvoie vers l'admin.
    const absolute = proofUrl && /^https:\/\//i.test(proofUrl) ? proofUrl : '';
    let message = lines.join('\n');
    if (absolute) message += `\nPreuve : ${absolute}`;
    else if (proofUrl) message += '\nPreuve jointe : à consulter dans l’espace d’administration.';
    const api = `https://api.telegram.org/bot${tg.botToken}`;
    const send = async (method, body) => {
      const res = await fetch(`${api}/${method}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) {
        console.error(`[notification] Telegram ${method} échoué :`, res.status);
      }
    };
    if (absolute && /\.(jpe?g|png|webp)(\?|$)/i.test(absolute)) {
      await send('sendPhoto', { chat_id: tg.chatId, photo: absolute, caption: message.slice(0, 1024) });
    } else if (absolute) {
      await send('sendDocument', { chat_id: tg.chatId, document: absolute, caption: message.slice(0, 1024) });
    } else {
      await send('sendMessage', { chat_id: tg.chatId, text: message.slice(0, 4096) });
    }
  } catch (err) {
    console.error('[notification] Telegram :', err.message);
  }
}

// Declaration d'un paiement manuel (Mobile Money, virement, especes, lien externe).
export async function declareManualPayment(reference, payload, options = {}) {
  const payment = await fetchPaymentByReference(reference);
  if (!payment) throw new HttpError(404, 'Paiement introuvable.');
  if (payment.status === 'Payé') throw new HttpError(409, 'Ce paiement est déjà réglé.');
  if (['stripe', 'paypal'].includes(payment.provider)) {
    throw new HttpError(400, "Ce moyen de paiement est confirmé automatiquement. Utilisez le bouton de paiement.");
  }
  if (payment.status === 'À confirmer') throw new HttpError(409, 'Ce paiement est déjà en cours de vérification.');
  if (!['En attente', 'Échoué'].includes(payment.status)) {
    throw new HttpError(409, "Ce paiement ne peut plus être déclaré.");
  }
  const settings = await getPaymentSettings();
  if (isPaymentExpired(payment, settings)) {
    throw new HttpError(409, 'Le délai de paiement est expiré. Relancez le paiement pour obtenir une nouvelle référence.');
  }
  const { rows } = await query(
    `UPDATE payments SET status = 'À confirmer', payer_reference = $1, payer_phone = $2,
       proof_url = COALESCE($3, proof_url), updated_at = now()
     WHERE id = $4 RETURNING *`,
    [payload.payerReference, payload.payerPhone || null, payload.proofUrl || null, payment.id],
  );
  const updated = normalizePaymentRow(rows[0]);
  await sendTelegramProof(updated, settings, {
    payerReference: payload.payerReference,
    proofUrl: payload.proofUrl,
  });
  return publicPayment(updated, settings);
}

export async function getPublicPayment(reference) {
  const payment = await fetchPaymentByReference(reference);
  if (!payment) throw new HttpError(404, 'Paiement introuvable.');
  return publicPayment(payment);
}

export async function listAdminPayments({ status, q } = {}) {
  const params = [];
  const where = [];
  if (status) {
    params.push(status);
    where.push(`p.status = $${params.length}`);
  }
  if (q) {
    params.push(`%${q}%`);
    where.push(`(p.reference ILIKE $${params.length} OR p.payer_reference ILIKE $${params.length}
      OR p.method_name ILIKE $${params.length} OR r.reference ILIKE $${params.length}
      OR r.data::text ILIKE $${params.length})`);
  }
  const { rows } = await query(
    `SELECT p.*, r.reference AS request_reference, r.data AS request_data, r.status AS request_status, r.type AS request_type
     FROM payments p JOIN requests r ON r.id = p.request_id
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY p.created_at DESC, p.id DESC LIMIT 500`,
    params,
  );
  return rows.map(normalizePaymentRow);
}

export async function getAdminPayment(id) {
  const { rows } = await query(
    `SELECT p.*, r.reference AS request_reference, r.data AS request_data, r.status AS request_status, r.type AS request_type
     FROM payments p JOIN requests r ON r.id = p.request_id WHERE p.id = $1`,
    [id],
  );
  return normalizePaymentRow(rows[0]);
}

export async function updateAdminPayment(id, { status, adminNote }) {
  const payment = await fetchPaymentById(id);
  if (!payment) throw new HttpError(404, 'Paiement introuvable.');
  if (!PAYMENT_STATUSES.includes(status)) throw new HttpError(400, 'Statut de paiement invalide.');
  const wasPaid = payment.status === 'Payé';
  const isPaid = status === 'Payé';
  const paidAt = isPaid ? (payment.paid_at || new Date().toISOString()) : (wasPaid ? null : payment.paid_at);
  const { rows } = await query(
    `UPDATE payments SET status = $1, admin_note = $2, paid_at = $3, updated_at = now()
     WHERE id = $4 RETURNING id`,
    [status, adminNote || null, paidAt, id],
  );
  if (isPaid) {
    await query(
      "UPDATE requests SET status = 'En cours', updated_at = now() WHERE id = $1 AND type = 'souscription' AND status = 'Nouvelle'",
      [payment.request_id],
    );
  }
  return getAdminPayment(rows[0].id);
}

// Synchronisation manuelle depuis l'admin : verifie/encaisse aupres de Stripe ou PayPal.
export async function syncAdminPayment(id) {
  const payment = await fetchPaymentById(id);
  if (!payment) throw new HttpError(404, 'Paiement introuvable.');
  if (payment.status === 'Payé') return getAdminPayment(id);
  if (!['stripe', 'paypal'].includes(payment.provider)) {
    throw new HttpError(400, "Ce moyen de paiement se valide manuellement : changez son statut en « Payé ».");
  }
  if (!payment.provider_ref) throw new HttpError(400, "Aucun paiement en ligne n'a été initié pour cette demande.");
  const settings = await getPaymentSettings();
  const result = payment.provider === 'stripe'
    ? await verifyStripePayment(payment, settings)
    : await verifyPayPalPayment(payment, settings);
  if (!result.paid) throw new HttpError(409, result.message || "Le paiement n'est pas encore confirmé.");
  await markPaymentPaid(payment.id, result.details || {});
  return getAdminPayment(id);
}

// Webhook Stripe : verification de signature et encaissement.
export async function handleStripeWebhook(rawBody, signature) {
  const settings = await getPaymentSettings();
  const secret = settings.stripe.webhookSecret;
  if (!secret) throw new HttpError(400, 'Webhook Stripe non configuré.');
  if (!signature) throw new HttpError(400, 'Signature Stripe absente.');
  const parts = Object.fromEntries(
    String(signature).split(',').map((part) => {
      const idx = part.indexOf('=');
      return [part.slice(0, idx), part.slice(idx + 1)];
    }),
  );
  const timestamp = Number(parts.t);
  const provided = parts.v1;
  if (!timestamp || !provided) throw new HttpError(400, 'Signature Stripe invalide.');
  if (Math.abs(Date.now() / 1000 - timestamp) > 300) throw new HttpError(400, 'Horodatage de la signature Stripe expiré.');
  const payload = `${parts.t}.${rawBody.toString('utf8')}`;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const providedBuf = Buffer.from(provided);
  const expectedBuf = Buffer.from(expected);
  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    throw new HttpError(400, 'Signature Stripe invalide.');
  }
  const event = JSON.parse(rawBody.toString('utf8'));
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const session = event.data?.object;
    if (session?.payment_status === 'paid' && session.metadata?.payment_id) {
      const paymentId = Number(session.metadata.payment_id);
      const payment = await fetchPaymentById(paymentId);
      if (payment && payment.status !== 'Payé') {
        await markPaymentPaid(payment.id, {
          provider: 'stripe',
          stripe_session_id: session.id,
          payment_intent: session.payment_intent || null,
          amount_total: session.amount_total ?? null,
          currency: session.currency || payment.currency,
          provider_paid_at: new Date().toISOString(),
          source: 'webhook',
        });
      }
    }
  }
  return { received: true };
}

// Verifie le statut Stripe sans encaisser (utile pour l'admin).
export async function checkPaymentProviderReadOnly(payment) {
  const settings = await getPaymentSettings();
  if (payment.provider === 'stripe') return verifyStripePayment(payment, settings);
  if (payment.provider === 'paypal') return verifyPayPalPayment(payment, settings);
  return { paid: payment.status === 'Payé', message: '' };
}

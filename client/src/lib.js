// Small helpers for the browser side.
import { addWorkingDays } from '@shared/catalog.js';

export const money = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
export const fmtDate = (d, withDay = true) =>
  new Date(d).toLocaleDateString('en-IN', { ...(withDay ? { weekday: 'short' } : {}), day: 'numeric', month: 'short' });
export const deliveryBy = (days) => fmtDate(addWorkingDays(new Date(), days));

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error || 'Something went wrong. Try again.');
    this.status = status;
    this.body = body;
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  let r;
  try {
    r = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiError(0, { error: 'You seem to be offline. Check your connection and try again.' });
  }
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new ApiError(r.status, data);
  return data;
}

export const store = {
  get(k, d) {
    try {
      return JSON.parse(localStorage.getItem('zorva.' + k)) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('zorva.' + k, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  },
};

/* ---- photos ---- */

export const PHOTO_TYPES = 'image/jpeg,image/png,image/webp';
const MAX_UPLOAD_MB = Number(import.meta.env.VITE_UPLOAD_MAX_MB) || 20;

// check a chosen file and read its size in pixels, before anything is uploaded
export function readPhoto(file) {
  return new Promise((resolve, reject) => {
    if (!file || !PHOTO_TYPES.split(',').includes(file.type)) return reject(new Error('Use a JPG, PNG or WebP photo.'));
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return reject(new Error(`That photo is over ${MAX_UPLOAD_MB} MB. Choose a smaller one.`));
    const src = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ file, src, w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => reject(new Error('That file could not be opened as a photo.'));
    img.src = src;
  });
}

// send a photo to the server; returns { id, url }
export async function uploadPhoto(file) {
  let r;
  try {
    r = await fetch('/api/uploads', { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
  } catch {
    throw new Error('The upload stopped. Check your connection and try again.');
  }
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new Error(data?.error || 'The upload failed. Try again.');
  return data;
}

// pixels needed on the shorter side for about 150 dots per inch
export const minPixels = (size) => Math.round((Math.min(size.w, size.h) / 2.54) * 150);

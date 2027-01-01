'use strict';
// Resizes on the phone. This also strips hidden details such as where the photo was taken.
window.mhShrink = async function (file) {
  let img, u;
  try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { u = URL.createObjectURL(file); img = new Image(); img.src = u; try { await img.decode(); } catch { URL.revokeObjectURL(u); throw new Error(/hei[cf]$/i.test(file.name) || /hei[cf]/.test(file.type) ? 'This computer can\'t read iPhone HEIC photos. Add it from your phone instead.' : 'We couldn\'t open this file as a photo.'); } }
  const W = img.width || img.naturalWidth, H = img.height || img.naturalHeight;
  const make = async (max, limit) => { for (let size = max, q = .86; ; size *= .85, q = Math.max(.6, q - .08)) { const k = Math.min(1, size / Math.max(W, H)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', q)); c.width = c.height = 0; if (!b) throw new Error('We couldn\'t prepare this photo.'); if (b.size <= limit || size < 500) return b; } };
  const out = { large: await make(2000, 3e6), small: await make(900, 5e5), ratio: W / H };
  img.close?.(); if (u) URL.revokeObjectURL(u); return out;
};

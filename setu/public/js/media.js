import { GEO_TIMEOUT_MS, JPEG_QUALITY, LOCALE, MAX_IMAGE_PX } from './config.js';
import { $ } from './dom.js';
import { state, t } from './state.js';

/** Downscales a photo in the browser so uploads stay small and fast. */
export function downscale(file) {
  return new Promise((resolve, reject) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, MAX_IMAGE_PX / Math.max(img.width, img.height)), canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height); URL.revokeObjectURL(url);
      resolve({ mime: 'image/jpeg', data: canvas.toDataURL('image/jpeg', JPEG_QUALITY).split(',')[1] });
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    img.src = url;
  });
}

export function toggleMic() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition, button = $('mic');
  if (!Recognition) { alert(t('nospeech')); return; }
  if (state.rec) { state.rec.stop(); return; }
  const rec = new Recognition(), base = $('text').value ? $('text').value + ' ' : '';
  rec.lang = LOCALE[state.lang]; rec.interimResults = false; rec.continuous = true;
  rec.onresult = ev => { $('text').value = base + Array.from(ev.results).map(r => r[0].transcript).join(' '); };
  rec.onend = () => { state.rec = null; button.setAttribute('aria-pressed', 'false'); button.textContent = t('mic'); };
  rec.start(); state.rec = rec; button.setAttribute('aria-pressed', 'true'); button.textContent = t('micStop');
}

export function addLocation() {
  if (!navigator.geolocation) { alert(t('locFail')); return; }
  navigator.geolocation.getCurrentPosition(({ coords: c }) => {
    const link = `https://maps.google.com/?q=${c.latitude.toFixed(5)},${c.longitude.toFixed(5)} (±${Math.round(c.accuracy)} m)`;
    $('text').value = `${$('text').value}\n${t('locLabel')}: ${link}`.trim();
  }, () => alert(t('locFail')), { enableHighAccuracy: true, timeout: GEO_TIMEOUT_MS });
}

export function shareOnWhatsApp() {
  const message = `${$('handMsg').textContent}\n${new Date().toLocaleString(LOCALE[state.lang])}`;
  window.open('https://wa.me/?text=' + encodeURIComponent(message), '_blank', 'noopener');
}

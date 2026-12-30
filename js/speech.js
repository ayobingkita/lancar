// Read-aloud and record-and-compare. Recordings stay in memory: never saved, never sent.
import { h, icon, button, toast, rich } from './ui.js';
import { t, plain } from './i18n.js';

export const canSpeak = () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
export const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

function voice() {
  const voices = speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith('en'));
  return voices.find((v) => v.lang === 'en-US' && v.localService) ?? voices.find((v) => v.lang === 'en-US') ?? voices[0] ?? null;
}

export function speak(text, rate = 0.95) {
  if (!canSpeak()) {
    toast(t('This browser cannot read aloud. Try Chrome or Safari.'));
    return false;
  }
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(plain(text));
  utterance.lang = 'en-US';
  utterance.rate = rate;
  const chosen = voice();
  if (chosen) utterance.voice = chosen;
  speechSynthesis.speak(utterance);
  return true;
}

export const listenButtons = (text) => h('span', { class: 'listen' },
  h('button', { type: 'button', class: 'btn btn-line small square', 'aria-label': t('Listen'), onclick: () => speak(text) }, icon('sound')),
  button(t('Slow'), { variant: 'line small', onclick: () => speak(text, 0.65) }));

/**
 * One recorder per screen. control() returns a Record button with its own playback;
 * stopAll() releases the microphone and forgets the audio.
 */
export function createRecorder() {
  let active = null;
  const urls = new Set();
  let closed = false;

  function control(label = t('Record yourself')) {
    if (!canRecord()) return h('span', { class: 'muted' }, t('Recording is not supported here. Say it aloud instead.'));
    const host = h('span', { class: 'recorder' });
    const player = h('audio', { controls: true, hidden: true, 'aria-label': t('Your recording') });
    const text = h('span', {}, label);
    const btn = h('button', { type: 'button', class: 'btn btn-line small record', 'aria-pressed': 'false' }, text);

    const idle = () => {
      btn.classList.remove('live');
      btn.setAttribute('aria-pressed', 'false');
      text.replaceChildren(...rich(t('Record again')));
    };

    btn.addEventListener('click', async () => {
      if (active?.button === btn) return active.stop();
      active?.stop();
      window.speechSynthesis?.cancel();
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch {
        return toast(t('The microphone is blocked. Allow it in your browser settings, or just say it aloud.'));
      }
      if (closed || active) return stream.getTracks().forEach((t) => t.stop());
      const media = new MediaRecorder(stream);
      const chunks = [];
      media.addEventListener('dataavailable', (e) => chunks.push(e.data));
      media.addEventListener('stop', () => {
        stream.getTracks().forEach((t) => t.stop());
        if (closed) return;
        const url = URL.createObjectURL(new Blob(chunks, { type: media.mimeType }));
        urls.add(url);
        player.src = url;
        player.hidden = false;
        idle();
      });
      const timeout = setTimeout(() => active?.button === btn && active.stop(), 60000);
      active = {
        button: btn,
        stop: () => {
          clearTimeout(timeout);
          active = null;
          if (media.state !== 'inactive') media.stop();
          idle();
        },
      };
      media.start();
      btn.classList.add('live');
      btn.setAttribute('aria-pressed', 'true');
      text.replaceChildren(...rich(t('Stop recording')));
    });
    host.append(btn, player);
    return host;
  }

  return {
    control,
    stop: () => active?.stop(),
    stopAll() {
      closed = true;
      active?.stop();
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    },
  };
}

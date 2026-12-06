'use strict';

(() => {
  const audio = document.getElementById('audio');
  const postcard = document.getElementById('postcard');
  const play = document.getElementById('play');
  const playIcon = document.getElementById('play-icon');
  const playState = document.getElementById('play-state');
  const seek = document.getElementById('seek');
  const current = document.getElementById('current');
  const duration = document.getElementById('duration');
  const volume = document.getElementById('volume');
  const mute = document.getElementById('mute');
  const volumeIcon = document.getElementById('volume-icon');
  const hint = document.getElementById('hint');
  const defaultHint = 'Найкраще слухати в навушниках.';
  let starting = false;
  let restoreVolume = 0.75;

  const formatTime = seconds => Number.isFinite(seconds)
    ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
    : '–:–';
  const isReady = () => Number.isFinite(audio.duration) && audio.duration > 0;
  const fill = (input, percentage) => input.style.setProperty('--fill', `${percentage}%`);

  function updateTimeline() {
    const ready = isReady();
    current.textContent = formatTime(audio.currentTime);
    duration.textContent = formatTime(audio.duration);
    seek.disabled = !ready;
    if (ready) {
      seek.value = String(Math.round(audio.currentTime / audio.duration * 1000));
      seek.setAttribute('aria-valuetext', `${formatTime(audio.currentTime)} із ${formatTime(audio.duration)}`);
      fill(seek, audio.currentTime / audio.duration * 100);
    }
  }

  function updateState() {
    const playing = !audio.paused && !audio.ended && !audio.error;
    postcard.classList.toggle('is-playing', playing);
    const label = playing ? 'Призупинити' : 'Відтворити';
    play.setAttribute('aria-label', label);
    play.title = label;
    playIcon.innerHTML = playing
      ? '<path d="M7 5h4v14H7zM14 5h4v14h-4z"/>'
      : '<path d="M8 4.5v15L20 12z"/>';
    playState.textContent = audio.error ? 'Запис недоступний'
      : audio.ended ? 'Послухаємо ще раз?'
      : playing ? 'Платівка звучить' : audio.currentTime > 0 ? 'Пауза' : 'Готова звучати';
  }

  function updateVolume() {
    const silent = audio.muted || audio.volume === 0;
    const percent = silent ? 0 : Math.round(audio.volume * 100);
    volume.value = String(percent);
    volume.setAttribute('aria-valuetext', `${percent}%`);
    fill(volume, percent);
    mute.setAttribute('aria-pressed', String(silent));
    const label = silent ? 'Увімкнути звук' : 'Вимкнути звук';
    mute.setAttribute('aria-label', label);
    mute.title = label;
    volumeIcon.innerHTML = silent
      ? '<path d="m11 5-6 4H2v6h3l6 4zM16 9l6 6m0-6-6 6"/>'
      : '<path d="m11 5-6 4H2v6h3l6 4zM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/>';
  }

  function showError() {
    hint.textContent = 'Не вдалося відкрити запис. Спробуй оновити сторінку.';
    updateState();
  }

  play.addEventListener('click', async () => {
    if (!audio.paused) { audio.pause(); return; }
    if (starting) return;
    starting = true;
    try {
      if (audio.ended) audio.currentTime = 0;
      if (audio.error) audio.load();
      await audio.play();
      hint.textContent = defaultHint;
    } catch (error) {
      if (error.name !== 'AbortError') showError();
    } finally {
      starting = false;
      updateState();
    }
  });

  seek.addEventListener('input', () => {
    if (isReady()) {
      audio.currentTime = Number(seek.value) / 1000 * audio.duration;
      updateTimeline();
    }
  });
  document.getElementById('back').addEventListener('click', () => {
    if (isReady()) audio.currentTime = Math.max(0, audio.currentTime - 10);
  });
  document.getElementById('forward').addEventListener('click', () => {
    if (isReady()) audio.currentTime = Math.min(audio.duration, audio.currentTime + 10);
  });
  volume.addEventListener('input', () => {
    audio.volume = Number(volume.value) / 100;
    audio.muted = audio.volume === 0;
    if (audio.volume > 0) restoreVolume = audio.volume;
    updateVolume();
  });
  mute.addEventListener('click', () => {
    if (audio.muted || audio.volume === 0) {
      if (audio.volume === 0) audio.volume = restoreVolume;
      audio.muted = false;
    } else {
      restoreVolume = audio.volume;
      audio.muted = true;
    }
    updateVolume();
  });

  ['loadedmetadata', 'durationchange', 'timeupdate', 'seeked', 'ended'].forEach(event => audio.addEventListener(event, updateTimeline));
  ['play', 'playing', 'pause', 'ended', 'emptied', 'seeked'].forEach(event => audio.addEventListener(event, updateState));
  audio.addEventListener('volumechange', updateVolume);
  audio.addEventListener('error', showError);
  audio.addEventListener('waiting', () => {
    postcard.classList.remove('is-playing');
    playState.textContent = 'Завантажую запис…';
  });

  // iOS may reserve volume changes for hardware controls. Do not show a slider that cannot work.
  try { audio.volume = 0.75; } catch { /* Hardware volume only. */ }
  if (Math.abs(audio.volume - 0.75) > 0.01) {
    volume.hidden = true;
    document.getElementById('device-volume').hidden = false;
  }
  updateVolume();
  updateTimeline();
  updateState();
})();

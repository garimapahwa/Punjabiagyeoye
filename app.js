const PLAYLIST_ID = 'PLSigooXCZiWE';

const SUPABASE_URL = 'https://cabynptqwaysexytbxum.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNhYnlucHRxd2F5c2V4eXRieHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYzNzk1NjAsImV4cCI6MjEwMTk1NTU2MH0.evrOgnpaj417i677PalJGJ5fWJsvSb2bnKo3saoiFms';

const statusCountEl = document.getElementById('status-count');

function initPresence() {
  if (!window.supabase || !statusCountEl) return;

  const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const presenceKey =
    (window.crypto && crypto.randomUUID && crypto.randomUUID()) || `${Date.now()}-${Math.random()}`;

  const channel = supabaseClient.channel('pind-radio-presence', {
    config: { presence: { key: presenceKey } },
  });

  channel
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      const count = Object.keys(state).length;
      statusCountEl.textContent = String(Math.max(count, 1));
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ online_at: new Date().toISOString() });
      }
    });
}

initPresence();

const clockEl = document.getElementById('clock');

function updateClock() {
  if (!clockEl) return;
  const now = new Date();
  let hours = now.getHours();
  const minutes = now.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'pm' : 'am';
  hours = hours % 12 || 12;
  clockEl.textContent = `${hours}:${minutes} ${ampm}`;
}

updateClock();
setInterval(updateClock, 15000);

let ytPlayer = null;
let isPlaying = false;
let isSeeking = false;
let durationSeconds = 0;
let progressTimer = null;

const playBtn = document.getElementById('play-btn');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const progress = document.getElementById('progress');
const currentTimeEl = document.getElementById('current-time');
const durationEl = document.getElementById('duration');
const titleEl = document.getElementById('current-title');
const artistEl = document.getElementById('current-artist');
const coverArtEl = document.getElementById('cover-art');

playBtn.disabled = true;

function formatTime(value) {
  if (!Number.isFinite(value) || value < 0) return '0:00';
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60);
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function setFill(pct) {
  progress.style.setProperty('--fill', `${pct}%`);
}

function setPlayingState(playing) {
  isPlaying = playing;
  coverArtEl.style.animationPlayState = playing ? 'running' : 'paused';
  playBtn.classList.toggle('is-playing', playing);
  playBtn.setAttribute('aria-pressed', String(playing));
  playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
}

function updateNowPlaying() {
  const data = ytPlayer.getVideoData();
  const videoId = data && data.video_id;
  titleEl.textContent = (data && data.title) || 'Loading…';
  artistEl.textContent = (data && data.author) || 'Pind Radio';
  if (videoId) {
    coverArtEl.style.backgroundImage = `url(https://i.ytimg.com/vi/${videoId}/hqdefault.jpg)`;
  }
}

function tick() {
  if (!ytPlayer || isSeeking) return;
  const current = ytPlayer.getCurrentTime();
  const duration = ytPlayer.getDuration();
  if (duration > 0) {
    durationSeconds = duration;
    progress.value = (current / duration) * 100;
    setFill(progress.value);
  }
  currentTimeEl.textContent = formatTime(current);
  durationEl.textContent = formatTime(durationSeconds);
}

function startTicking() {
  stopTicking();
  progressTimer = setInterval(tick, 500);
}

function stopTicking() {
  if (progressTimer) clearInterval(progressTimer);
  progressTimer = null;
}

function onPlayerReady() {
  const list = ytPlayer.getPlaylist();
  const count = Array.isArray(list) ? list.length : 0;
  if (count > 0) {
    const randomIndex = Math.floor(Math.random() * count);
    ytPlayer.cuePlaylist({ listType: 'playlist', list: PLAYLIST_ID, index: randomIndex });
  }
  ytPlayer.setShuffle(true);
  playBtn.disabled = false;
  updateNowPlaying();
}

function onPlayerStateChange(event) {
  if (event.data === YT.PlayerState.PLAYING) {
    setPlayingState(true);
    updateNowPlaying();
    startTicking();
  } else if (event.data === YT.PlayerState.PAUSED || event.data === YT.PlayerState.ENDED) {
    setPlayingState(false);
    stopTicking();
  } else if (event.data === YT.PlayerState.CUED) {
    updateNowPlaying();
  }
}

window.onYouTubeIframeAPIReady = function onYouTubeIframeAPIReady() {
  ytPlayer = new YT.Player('yt-mount', {
    height: '1',
    width: '1',
    playerVars: {
      listType: 'playlist',
      list: PLAYLIST_ID,
      autoplay: 0,
      controls: 0,
      disablekb: 1,
      playsinline: 1,
      rel: 0,
    },
    events: {
      onReady: onPlayerReady,
      onStateChange: onPlayerStateChange,
    },
  });
};

playBtn.addEventListener('click', () => {
  if (!ytPlayer) return;
  if (isPlaying) {
    ytPlayer.pauseVideo();
  } else {
    ytPlayer.playVideo();
  }
});

prevBtn.addEventListener('click', () => {
  if (!ytPlayer) return;
  ytPlayer.previousVideo();
});

nextBtn.addEventListener('click', () => {
  if (!ytPlayer) return;
  ytPlayer.nextVideo();
});

progress.addEventListener('pointerdown', () => {
  isSeeking = true;
});

progress.addEventListener('input', () => {
  setFill(progress.value);
  if (durationSeconds > 0) {
    currentTimeEl.textContent = formatTime((Number(progress.value) / 100) * durationSeconds);
  }
});

progress.addEventListener('change', () => {
  if (ytPlayer && durationSeconds > 0) {
    ytPlayer.seekTo((Number(progress.value) / 100) * durationSeconds, true);
  }
  isSeeking = false;
});

(function () {
  const { BUILTIN_TRACKS, generateCoverSvg } = window.AetherTracks;
  const Audio = window.AetherAudio;
  const Viz = window.AetherVisualizer;

  // App State
  const savedRemoteTracks = JSON.parse(localStorage.getItem('aether_remote_tracks') || '[]');
  let tracks = [...savedRemoteTracks];
  let localTracks = [];
  let discoverTracks = [];
  let activePlatform = 'youtube';
  let discoverQuery = '';
  let discoverLoadedOnce = false;
  let currentTrackId = tracks[0] ? tracks[0].id : null;
  let activeSourceFilter = 'all';
  let currentSearchLabel = '';
  let isShuffle = false;
  let repeatMode = 'all'; // 'off' | 'all' | 'one'
  let isMuted = false;
  let favorites = new Set(JSON.parse(localStorage.getItem('aether_favs') || '[]'));

  // User-created albums (full track objects are stored so they stay playable)
  let albums = [];
  try {
    albums = JSON.parse(localStorage.getItem('aether_albums') || '[]') || [];
  } catch (e) {
    albums = [];
  }
  let activeAlbumId = null;
  let albumModalTrackId = null;

  const ALBUM_PALETTE = [
    ['#7c5cff', '#4a2fd0'],
    ['#ff4d6d', '#a4133c'],
    ['#0ea5e9', '#0369a1'],
    ['#10b981', '#047857'],
    ['#f59e0b', '#b45309'],
    ['#c026d3', '#86198f'],
    ['#f97316', '#c2410c'],
    ['#64748b', '#334155']
  ];

  const EQ_LABELS = ['60 Hz', '230 Hz', '910 Hz', '3.6 kHz', '14 kHz'];
  const EQ_PRESETS = {
    flat: [0, 0, 0, 0, 0],
    bass: [7, 4, 0, -1, 1],
    electronic: [5, 2, -2, 4, 6],
    vocal: [-2, 0, 4, 5, 2],
    night: [4, 2, -1, -3, -4]
  };
  let eqValues = [0, 0, 0, 0, 0];

  // DOM Cache
  const els = {
    appShell: document.getElementById('app-shell'),
    sidebar: document.getElementById('sidebar'),
    mobileMenuBtn: document.getElementById('mobile-menu-btn'),
    mobileCloseBtn: document.getElementById('mobile-close-btn'),
    queueToggleBtn: document.getElementById('queue-toggle-btn'),
    queueCloseBtn: document.getElementById('queue-close-btn'),
    globalSearchForm: document.getElementById('global-search-form'),
    searchInput: document.getElementById('search-input'),
    genrePills: document.getElementById('genre-pills'),
    localFilterPill: document.getElementById('local-filter-pill'),
    spotifySearchLink: document.getElementById('spotify-search-link'),
    tracklistHeading: document.getElementById('tracklist-heading'),
    tracklist: document.getElementById('tracklist'),
    favoritesList: document.getElementById('favorites-list'),
    trackCountLabel: document.getElementById('track-count-label'),
    favCount: document.getElementById('fav-count'),
    favSubtitle: document.getElementById('fav-subtitle'),

    // My Albums
    albumsCount: document.getElementById('albums-count'),
    albumsHeading: document.getElementById('albums-heading'),
    albumsSubtitle: document.getElementById('albums-subtitle'),
    albumsBackBtn: document.getElementById('albums-back-btn'),
    albumPlayBtn: document.getElementById('album-play-btn'),
    albumDeleteBtn: document.getElementById('album-delete-btn'),
    createAlbumBtn: document.getElementById('create-album-btn'),
    albumCreateForm: document.getElementById('album-create-form'),
    albumNameInput: document.getElementById('album-name-input'),
    albumGrid: document.getElementById('album-grid'),
    albumTracklist: document.getElementById('album-tracklist'),
    albumModal: document.getElementById('album-modal'),
    albumModalClose: document.getElementById('album-modal-close'),
    albumModalTrack: document.getElementById('album-modal-track'),
    albumModalList: document.getElementById('album-modal-list'),
    albumModalCreate: document.getElementById('album-modal-create'),
    albumModalInput: document.getElementById('album-modal-input'),

    // Hero
    heroCard: document.getElementById('hero-card'),
    heroVinylStage: document.getElementById('hero-vinyl-stage'),
    heroEmbedStage: document.getElementById('hero-embed-stage'),
    heroCoverArt: document.getElementById('hero-cover-art'),
    heroTitle: document.getElementById('hero-title'),
    heroArtist: document.getElementById('hero-artist'),
    heroDesc: document.getElementById('hero-desc'),
    heroBpmBadge: document.getElementById('hero-bpm-badge'),
    heroGenreBadge: document.getElementById('hero-genre-badge'),
    heroStateBadge: document.getElementById('hero-state-badge'),
    heroPlayBtn: document.getElementById('hero-play-btn'),
    heroPlayLabel: document.getElementById('hero-play-label'),
    heroNextBtn: document.getElementById('hero-next-btn'),
    heroFavBtn: document.getElementById('hero-fav-btn'),
    heroVizBtn: document.getElementById('hero-viz-btn'),

    // Visualizer View
    vizTrackLabel: document.getElementById('viz-track-label'),
    vizCoverRing: document.getElementById('viz-cover-ring'),
    vizHudBpm: document.getElementById('viz-hud-bpm'),
    vizHudTitle: document.getElementById('viz-hud-title'),
    vizHudArtist: document.getElementById('viz-hud-artist'),
    vizModes: document.getElementById('viz-modes'),

    // Drawer
    drawerCover: document.getElementById('drawer-cover'),
    drawerTitle: document.getElementById('drawer-title'),
    drawerArtist: document.getElementById('drawer-artist'),
    specBpm: document.getElementById('spec-bpm'),
    specKey: document.getElementById('spec-key'),
    specGenre: document.getElementById('spec-genre'),
    drawerStory: document.getElementById('drawer-story'),
    queueList: document.getElementById('queue-list'),

    // Player Dock
    playerThumb: document.getElementById('player-thumb'),
    playerTitle: document.getElementById('player-title'),
    playerArtist: document.getElementById('player-artist'),
    playerFavBtn: document.getElementById('player-fav-btn'),
    playMainBtn: document.getElementById('play-main-btn'),
    prevBtn: document.getElementById('prev-btn'),
    nextBtn: document.getElementById('next-btn'),
    shuffleBtn: document.getElementById('shuffle-btn'),
    repeatBtn: document.getElementById('repeat-btn'),
    seekBar: document.getElementById('seek-bar'),
    seekFill: document.getElementById('seek-fill'),
    seekThumb: document.getElementById('seek-thumb'),
    currentTime: document.getElementById('current-time'),
    totalTime: document.getElementById('total-time'),
    muteBtn: document.getElementById('mute-btn'),
    volumeSlider: document.getElementById('volume-slider'),
    playerVizShortcut: document.getElementById('player-viz-shortcut'),
    engineStatusText: document.getElementById('engine-status-text'),

    // Equalizer & FX
    eqBands: document.getElementById('eq-bands'),
    eqPresets: document.getElementById('eq-presets'),
    fxFilterSlider: document.getElementById('fx-filter-slider'),
    fxFilterVal: document.getElementById('fx-filter-val'),
    fxDelaySlider: document.getElementById('fx-delay-slider'),
    fxDelayVal: document.getElementById('fx-delay-val'),
    fxSpeedSlider: document.getElementById('fx-speed-slider'),
    fxSpeedVal: document.getElementById('fx-speed-val'),
    fxResetBtn: document.getElementById('fx-reset-btn'),

    // Upload
    fileUploadInput: document.getElementById('file-upload-input'),
    uploadTriggerBtn: document.getElementById('upload-trigger-btn'),
    dropOverlay: document.getElementById('drop-overlay'),
    toast: document.getElementById('toast'),

    // Discover Platforms
    platformTabs: document.getElementById('platform-tabs'),
    discoverStreamArea: document.getElementById('discover-stream-area'),
    discoverSearchForm: document.getElementById('discover-search-form'),
    discoverSearchInput: document.getElementById('discover-search-input'),
    discoverQuickTags: document.getElementById('discover-quick-tags'),
    discoverResultInfo: document.getElementById('discover-result-info'),
    discoverGrid: document.getElementById('discover-grid'),
    embedPanel: document.getElementById('embed-panel'),
    embedForm: document.getElementById('embed-form'),
    embedUrlInput: document.getElementById('embed-url-input'),
    embedExamples: document.getElementById('embed-examples'),
    embedFrameCard: document.getElementById('embed-frame-card')
  };

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2600);
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function getTrackById(id) {
    return tracks.find((t) => t.id === id) || tracks[0] || null;
  }

  function applyTrackTheme(track) {
    const [c1, c2, c3] = track.colors;
    const root = document.documentElement;
    root.style.setProperty('--accent-1', c1);
    root.style.setProperty('--accent-2', c2);
    root.style.setProperty('--accent-3', c3);
    Viz.setColors(track.colors);
  }

  function updatePlayingBodyClass(playing) {
    document.body.classList.toggle('is-playing', playing);
    els.heroPlayLabel.textContent = playing ? 'Пауза' : 'Слухати зараз';
    const badgeSpan = els.heroStateBadge.querySelector('span:last-child');
    if (badgeSpan) {
      badgeSpan.textContent = playing ? 'В ЕФІРІ ЗАРАЗ' : 'ГОТОВИЙ ДО ЕФІРУ';
    }
  }

  function renderCoverHtml(track) {
    if (track && track.coverUrl) {
      return `<img src="${escapeHtml(track.coverUrl)}" alt="${escapeHtml(track.title)}" loading="lazy" />`;
    }
    return generateCoverSvg(track);
  }

  function renderCurrentTrackInfo() {
    const track = getTrackById(currentTrackId);
    if (!track) return;
    const coverHtml = renderCoverHtml(track);
    const isLiked = favorites.has(track.id);

    applyTrackTheme(track);

    // Hero
    els.heroCoverArt.innerHTML = coverHtml;
    els.heroTitle.textContent = track.title;
    els.heroArtist.textContent = `${track.artist} · ${track.album}`;
    els.heroDesc.textContent = track.description;
    if (track.isRemote) {
      els.heroBpmBadge.textContent = track.isLive ? `${track.source} · LIVE` : `${track.source} · ${track.key}`;
    } else {
      els.heroBpmBadge.textContent = track.isLocal ? `LOCAL · ${track.key}` : `${track.bpm} BPM · ${track.key}`;
    }
    els.heroGenreBadge.textContent = (track.source || track.genre || 'MUSIC').toUpperCase();
    els.heroFavBtn.classList.toggle('liked', isLiked);

    // Visualizer HUD
    els.vizTrackLabel.textContent = `${track.title} — ${track.artist}`;
    els.vizCoverRing.innerHTML = coverHtml;
    els.vizHudBpm.textContent = track.isRemote
      ? `${track.source.toUpperCase()} · ${track.isLive ? 'LIVE' : track.key}`
      : (track.isLocal ? 'ЛОКАЛЬНИЙ АУДІОПОТІК' : `${track.bpm} BPM · ${track.key}`);
    els.vizHudTitle.textContent = track.title;
    els.vizHudArtist.textContent = track.artist;

    // Drawer
    els.drawerCover.innerHTML = coverHtml;
    els.drawerTitle.textContent = track.title;
    els.drawerArtist.textContent = track.artist;
    els.specBpm.textContent = track.isRemote ? (track.isLive ? 'LIVE' : track.source) : (track.isLocal ? 'AUTO' : `${track.bpm} BPM`);
    els.specKey.textContent = track.key;
    els.specGenre.textContent = track.genre;
    els.drawerStory.textContent = track.description;

    // Player Dock
    els.playerThumb.innerHTML = coverHtml;
    els.playerTitle.textContent = track.title;
    els.playerArtist.textContent = track.artist;
    els.playerFavBtn.classList.toggle('liked', isLiked);
    els.totalTime.textContent = track.isLive ? 'LIVE' : (track.durationText || formatTime(track.duration));

    // Status pill
    if (track.isRemote) {
      els.engineStatusText.textContent = track.playMode === 'embed'
        ? `${track.source.toUpperCase()} PLAYER`
        : `${track.source.toUpperCase()} STREAM`;
    } else {
      els.engineStatusText.textContent = 'LOCAL AUDIO STREAM';
    }
  }

  function getFilteredTracks() {
    return tracks.filter((t) => {
      if (activeSourceFilter !== 'all') {
        if (activeSourceFilter === 'Local' && !t.isLocal) return false;
        if (activeSourceFilter !== 'Local' && t.source !== activeSourceFilter) return false;
      }
      return true;
    });
  }

  function createTrackRowHtml(track, index, opts = {}) {
    const isActive = track.id === currentTrackId;
    const isLiked = favorites.has(track.id);
    const srcName = track.isLocal ? 'Local' : (track.source || track.genre || 'Music');
    const durLabel = track.isLive ? 'LIVE' : (track.durationText || (track.duration > 0 ? formatTime(track.duration) : 'STREAM'));
    const albumBtn = opts.albumAction === 'remove'
      ? `<button class="track-album-btn danger" data-album-remove="${escapeHtml(track.id)}" aria-label="Прибрати з альбому" title="Прибрати з альбому">
           <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/></svg>
         </button>`
      : `<button class="track-album-btn" data-album-track="${escapeHtml(track.id)}" aria-label="Додати в альбом" title="Додати в альбом">
           <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
         </button>`;
    return `
      <div class="track-row ${isActive ? 'active' : ''}" data-track-id="${escapeHtml(track.id)}">
        <div class="track-index">
          <span class="track-num">${String(index + 1).padStart(2, '0')}</span>
          <svg class="track-play-ico" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>
          <div class="eq-bars"><span></span><span></span><span></span></div>
        </div>
        <div class="track-cover">${renderCoverHtml(track)}</div>
        <div class="track-main">
          <strong>${escapeHtml(track.title)}</strong>
          <span>${escapeHtml(track.artist)} · ${escapeHtml(track.album)}</span>
        </div>
        <span class="source-pill-badge" data-src="${escapeHtml(srcName)}">${escapeHtml(srcName)}</span>
        <span class="track-bpm">${escapeHtml(track.key || 'HQ')}</span>
        <span class="track-dur">${escapeHtml(durLabel)}</span>
        <button class="track-fav-btn ${isLiked ? 'liked' : ''}" data-fav-id="${escapeHtml(track.id)}" aria-label="В улюблені">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
        </button>
        ${albumBtn}
      </div>
    `;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderTracklists() {
    const filtered = getFilteredTracks();
    els.trackCountLabel.textContent = `${filtered.length} ${pluralizeTracks(filtered.length)} у добірці`;

    if (filtered.length === 0) {
      els.tracklist.innerHTML = `
        <div class="empty-state">
          <h3>Нічого не знайдено</h3>
          <p>Спробуйте інший запит або скиньте фільтр жанру</p>
        </div>
      `;
    } else {
      els.tracklist.innerHTML = filtered.map((t, i) => createTrackRowHtml(t, i)).join('');
    }

    // Favorites view
    const favTracks = tracks.filter((t) => favorites.has(t.id));
    els.favCount.textContent = favTracks.length;
    els.favSubtitle.textContent = `${favTracks.length} ${pluralizeTracks(favTracks.length)} у вашій колекції`;
    if (favTracks.length === 0) {
      els.favoritesList.innerHTML = `
        <div class="empty-state">
          <h3>Поки що порожньо</h3>
          <p>Натисніть на серце біля будь-якого треку, щоб зберегти його сюди</p>
        </div>
      `;
    } else {
      els.favoritesList.innerHTML = favTracks.map((t, i) => createTrackRowHtml(t, i)).join('');
    }

    // Queue Drawer
    els.queueList.innerHTML = tracks.map((t) => `
      <button class="queue-item ${t.id === currentTrackId ? 'active' : ''}" data-track-id="${t.id}">
        <div class="queue-item-cover">${renderCoverHtml(t)}</div>
        <div class="queue-item-info">
          <strong>${escapeHtml(t.title)}</strong>
          <span>${escapeHtml(t.artist)} · ${t.isLive ? 'LIVE' : formatTime(t.duration)}</span>
        </div>
      </button>
    `).join('');
  }

  function pluralizeTracks(n) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return 'композиція';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'композиції';
    return 'композицій';
  }

  function hideHeroEmbed() {
    els.heroCard.classList.remove('has-embed');
    els.heroEmbedStage.style.display = 'none';
    els.heroEmbedStage.innerHTML = '';
    els.heroVinylStage.style.display = 'grid';
  }

  function showHeroEmbed(track) {
    els.heroCard.classList.add('has-embed');
    els.heroVinylStage.style.display = 'none';
    els.heroEmbedStage.style.display = 'block';
    els.heroEmbedStage.innerHTML = `<iframe src="${escapeHtml(track.embedUrl)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  }

  function selectAndPlayTrack(id, autoPlay = true) {
    const track = getTrackById(id);
    if (!track) return;
    const isSame = track.id === currentTrackId;

    if (track.playMode === 'embed') {
      Audio.pause();
      if (isSame && els.heroEmbedStage.style.display === 'block') {
        hideHeroEmbed();
        updatePlayingBodyClass(false);
        return;
      }
      currentTrackId = track.id;
      showHeroEmbed(track);
      renderCurrentTrackInfo();
      renderTracklists();
      updatePlayingBodyClass(true);
      switchView('home');
      return;
    }

    hideHeroEmbed();
    if (isSame && autoPlay) {
      const playing = Audio.toggle();
      updatePlayingBodyClass(playing);
      return;
    }

    currentTrackId = track.id;
    Audio.loadTrack(track, autoPlay);
    renderCurrentTrackInfo();
    renderTracklists();
    updatePlayingBodyClass(Audio.getIsPlaying());
  }

  function updateSourcePillCounts(counts) {
    const pills = els.genrePills.querySelectorAll('.pill[data-source]');
    pills.forEach((pill) => {
      const src = pill.dataset.source;
      if (src === 'all') {
        pill.textContent = `Усі джерела (${tracks.length})`;
      } else if (src === 'Local') {
        pill.textContent = `Мої файли (${localTracks.length})`;
      } else if (counts && typeof counts[src] === 'number') {
        pill.textContent = `${src} (${counts[src]})`;
      } else {
        pill.textContent = src;
      }
    });
  }

  async function performGlobalSearch(query) {
    const q = (query || '').trim();
    currentSearchLabel = q;
    activeSourceFilter = 'all';
    els.genrePills.querySelectorAll('.pill').forEach((p) => {
      p.classList.toggle('active', p.dataset.source === 'all');
    });

    if (els.spotifySearchLink) {
      els.spotifySearchLink.href = q
        ? `https://open.spotify.com/search/${encodeURIComponent(q)}`
        : 'https://open.spotify.com/search';
    }

    els.tracklistHeading.textContent = q ? `Варіації за запитом «${q}»` : 'Популярні треки з усіх майданчиків';
    els.trackCountLabel.textContent = 'Пошук на YouTube, SoundCloud, Deezer, Apple Music та Audius...';
    els.tracklist.innerHTML = Array.from({ length: 6 })
      .map(() => '<div class="track-row-skeleton"></div>')
      .join('');

    let remoteItems = [];
    let sourceCounts = {};
    let viaFallback = false;

    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Помилка пошуку');

      remoteItems = data.tracks || [];
      sourceCounts = data.counts || {};
    } catch (apiErr) {
      // Static hosting (GitHub Pages, file://) has no /api/search → Apple Music previews directly
      try {
        const term = q || 'top hits 2026';
        const fres = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=24`);
        const fdata = await fres.json();
        remoteItems = (fdata.results || [])
          .filter((r) => r.previewUrl)
          .map((r) => ({
            id: `itunes-${r.trackId}`,
            title: r.trackName || 'Untitled',
            artist: r.artistName || 'Artist',
            album: r.collectionName || 'Apple Music',
            genre: r.primaryGenreName || 'Music',
            bpm: 120,
            key: 'AAC 30s',
            duration: 30,
            coverUrl: (r.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
            playMode: 'audio',
            streamUrl: r.previewUrl,
            externalUrl: r.trackViewUrl || 'https://music.apple.com',
            source: 'Apple Music',
            colors: ['#fb7185', '#e11d48', '#fbbf24'],
            isRemote: true,
            isLive: false,
            isPreview: true,
            description: `Офіційне прев'ю Apple Music · ${r.collectionName || ''}.`
          }));
        sourceCounts = { 'Apple Music': remoteItems.length };
        viaFallback = true;
      } catch (fbErr) {
        els.trackCountLabel.textContent = 'Помилка завантаження з майданчиків';
        els.tracklist.innerHTML = `
          <div class="empty-state">
            <h3>Не вдалося підключитися до пошуку</h3>
            <p>${escapeHtml(apiErr.message)}. Спробуйте пізніше або відкрийте сайт через server.py (http://localhost:8765).</p>
          </div>
        `;
        return;
      }
    }

    {
      tracks = [...localTracks, ...remoteItems];
      updateSourcePillCounts(sourceCounts);

      if (!currentTrackId && tracks.length > 0) {
        currentTrackId = tracks[0].id;
        if (tracks[0].playMode !== 'embed') {
          Audio.loadTrack(tracks[0], false);
        }
        renderCurrentTrackInfo();
      } else if (!tracks.some((t) => t.id === currentTrackId) && tracks.length > 0 && !Audio.getIsPlaying()) {
        currentTrackId = tracks[0].id;
        if (tracks[0].playMode !== 'embed') {
          Audio.loadTrack(tracks[0], false);
        }
        renderCurrentTrackInfo();
      }

      renderTracklists();
      if (q) {
        showToast(
          viaFallback
            ? `Знайдено ${remoteItems.length} варіацій (Apple Music — офіційні прев'ю)`
            : `Знайдено ${remoteItems.length} варіацій з різних майданчиків`
        );
      }
    }
  }

  function playNext(fromAutoEnd = false) {
    if (fromAutoEnd && repeatMode === 'one') {
      Audio.seek(0);
      Audio.play();
      updatePlayingBodyClass(true);
      return;
    }

    const pool = tracks;
    if (pool.length === 0) return;

    if (isShuffle && pool.length > 1) {
      const candidates = pool.filter((t) => t.id !== currentTrackId);
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      selectAndPlayTrack(next.id, true);
      return;
    }

    const idx = pool.findIndex((t) => t.id === currentTrackId);
    const isLast = idx === pool.length - 1;
    if (isLast && fromAutoEnd && repeatMode === 'off') {
      updatePlayingBodyClass(false);
      return;
    }
    const nextIdx = (idx + 1) % pool.length;
    selectAndPlayTrack(pool[nextIdx].id, true);
  }

  function playPrev() {
    const state = Audio.getTimeState();
    if (state.currentTime > 4) {
      Audio.seek(0);
      return;
    }
    const idx = tracks.findIndex((t) => t.id === currentTrackId);
    const prevIdx = (idx - 1 + tracks.length) % tracks.length;
    selectAndPlayTrack(tracks[prevIdx].id, true);
  }

  function toggleFavorite(id, extraTrackObj = null) {
    if (extraTrackObj) {
      ensureTrackInQueue(extraTrackObj, false);
    }
    if (favorites.has(id)) {
      favorites.delete(id);
      showToast('Видалено з улюблених');
    } else {
      favorites.add(id);
      showToast('Додано в улюблені');
    }
    localStorage.setItem('aether_favs', JSON.stringify([...favorites]));
    const remoteFavs = tracks.filter((t) => t.isRemote && favorites.has(t.id));
    localStorage.setItem('aether_remote_tracks', JSON.stringify(remoteFavs));
    renderCurrentTrackInfo();
    renderTracklists();
    renderDiscoverGrid();
  }

  function ensureTrackInQueue(trackObj, notify = true) {
    const existing = tracks.find((t) => t.id === trackObj.id);
    if (!existing) {
      tracks.push(trackObj);
      renderTracklists();
      if (notify) showToast(`Додано в чергу: ${trackObj.title}`);
    } else if (notify) {
      showToast('Трек вже є у черзі');
    }
    return existing || trackObj;
  }

  /* ---------- My Albums ---------- */
  function saveAlbums() {
    localStorage.setItem('aether_albums', JSON.stringify(albums));
    if (els.albumsCount) els.albumsCount.textContent = albums.length;
  }

  function findTrackAnywhere(id) {
    return tracks.find((t) => t.id === id)
      || albums.flatMap((a) => a.tracks || []).find((t) => t.id === id)
      || null;
  }

  function createAlbum(name, track = null) {
    const clean = (name || '').trim();
    if (!clean) return null;
    const palette = ALBUM_PALETTE[albums.length % ALBUM_PALETTE.length];
    const album = {
      id: `alb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: clean,
      color: palette[0],
      color2: palette[1],
      createdAt: Date.now(),
      tracks: track ? [track] : []
    };
    albums.unshift(album);
    saveAlbums();
    return album;
  }

  function deleteAlbum(id) {
    const album = albums.find((a) => a.id === id);
    if (!album) return;
    albums = albums.filter((a) => a.id !== id);
    if (activeAlbumId === id) activeAlbumId = null;
    saveAlbums();
    renderAlbumsView();
    showToast(`Альбом «${album.name}» видалено`);
  }

  function addTrackToAlbum(albumId, track) {
    const album = albums.find((a) => a.id === albumId);
    if (!album || !track) return false;
    if (album.tracks.some((t) => t.id === track.id)) return false;
    album.tracks.push(track);
    saveAlbums();
    return true;
  }

  function removeTrackFromAlbum(albumId, trackId) {
    const album = albums.find((a) => a.id === albumId);
    if (!album) return;
    album.tracks = album.tracks.filter((t) => t.id !== trackId);
    saveAlbums();
    renderAlbumsView();
    showToast('Трек прибрано з альбому');
  }

  function albumCoverHtml(album) {
    const initial = escapeHtml((album.name || '?').trim().charAt(0).toUpperCase());
    return `
      <div class="album-cover" style="--alb-a:${album.color};--alb-b:${album.color2}">
        <div class="album-vinyl"></div>
        <span class="album-initial">${initial}</span>
        <span class="album-count-pill">${album.tracks.length} ${pluralizeTracks(album.tracks.length)}</span>
      </div>`;
  }

  function renderAlbumsView() {
    if (!els.albumGrid) return;
    if (els.albumsCount) els.albumsCount.textContent = albums.length;

    if (activeAlbumId) {
      renderAlbumDetail(activeAlbumId);
      return;
    }

    // Grid mode
    els.albumGrid.hidden = false;
    els.albumTracklist.hidden = true;
    els.albumsBackBtn.hidden = true;
    els.albumPlayBtn.hidden = true;
    els.albumDeleteBtn.hidden = true;
    els.albumCreateForm.hidden = true;
    els.createAlbumBtn.hidden = false;
    els.albumsHeading.textContent = 'Мої альбоми';
    els.albumsSubtitle.textContent = albums.length
      ? `${albums.length} ${albums.length === 1 ? 'альбом' : 'альбоми'} у вашій колекції`
      : 'Власні збірки з будь-яких треків';

    if (albums.length === 0) {
      els.albumGrid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>Ще немає альбомів</h3>
          <p>Натисніть «＋ Новий альбом», а потім додавайте треки кнопкою «+» біля них у будь-якому списку</p>
        </div>`;
      return;
    }

    els.albumGrid.innerHTML = albums.map((album) => `
      <div class="album-card" data-album-id="${album.id}">
        ${albumCoverHtml(album)}
        <button class="album-card-del" data-album-delete="${album.id}" aria-label="Видалити альбом" title="Видалити альбом">✕</button>
        <h4>${escapeHtml(album.name)}</h4>
        <p>${album.tracks.length} ${pluralizeTracks(album.tracks.length)}</p>
      </div>`).join('');
  }

  function renderAlbumDetail(id) {
    const album = albums.find((a) => a.id === id);
    if (!album) {
      activeAlbumId = null;
      renderAlbumsView();
      return;
    }

    els.albumGrid.hidden = true;
    els.albumTracklist.hidden = false;
    els.albumsBackBtn.hidden = false;
    els.albumPlayBtn.hidden = false;
    els.albumDeleteBtn.hidden = false;
    els.albumCreateForm.hidden = true;
    els.createAlbumBtn.hidden = true;
    els.albumsHeading.textContent = album.name;
    els.albumsSubtitle.textContent = `${album.tracks.length} ${pluralizeTracks(album.tracks.length)} · створено ${new Date(album.createdAt).toLocaleDateString('uk-UA')}`;

    if (album.tracks.length === 0) {
      els.albumTracklist.innerHTML = `
        <div class="empty-state">
          <h3>Альбом порожній</h3>
          <p>Натисніть «+» біля будь-якого треку в списку, щоб додати його сюди</p>
        </div>`;
      return;
    }
    els.albumTracklist.innerHTML = album.tracks
      .map((t, i) => createTrackRowHtml(t, i, { albumAction: 'remove' }))
      .join('');
  }

  function openAlbumModal(trackId) {
    const track = findTrackAnywhere(trackId);
    albumModalTrackId = trackId;
    els.albumModalTrack.textContent = track ? `${track.title} — ${track.artist}` : '';
    renderAlbumModalList();
    els.albumModal.hidden = false;
    els.albumModalInput.value = '';
  }

  function closeAlbumModal() {
    els.albumModal.hidden = true;
    albumModalTrackId = null;
  }

  function renderAlbumModalList() {
    if (albums.length === 0) {
      els.albumModalList.innerHTML = '<p class="modal-empty">Альбомів ще немає — створіть перший нижче</p>';
      return;
    }
    els.albumModalList.innerHTML = albums.map((album) => `
      <button type="button" class="album-pick-row" data-pick-album="${album.id}">
        <span class="album-pick-dot" style="background:linear-gradient(135deg, ${album.color}, ${album.color2})"></span>
        <span class="album-pick-name">${escapeHtml(album.name)}</span>
        <span class="album-pick-count">${album.tracks.length}</span>
      </button>`).join('');
  }

  async function fetchDiscoverTracks(source, query) {
    if (source === 'embed') return;
    activePlatform = source;
    discoverQuery = query;

    els.discoverResultInfo.textContent = 'Завантаження з платформи...';
    els.discoverGrid.innerHTML = Array.from({ length: 8 })
      .map(() => '<div class="skeleton-card"></div>')
      .join('');

    try {
      let items = [];
      let apiOk = false;
      if (window.location.protocol !== 'file:') {
        try {
          const res = await fetch(`/api/discover?source=${encodeURIComponent(source)}&q=${encodeURIComponent(query)}`);
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Помилка завантаження');
          items = data.tracks || [];
          apiOk = true;
        } catch (apiErr) {
          // No local API (static hosting like GitHub Pages) → fall through to direct fetch
          apiOk = false;
        }
      }
      if (!apiOk) {
        // Direct CORS fallback if opened without local Python server
        if (source === 'itunes') {
          const term = query || 'synthwave electronic hits';
          const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=24`);
          const data = await res.json();
          items = (data.results || []).filter((r) => r.previewUrl).map((r) => ({
            id: `itunes-${r.trackId}`,
            title: r.trackName,
            artist: r.artistName,
            album: r.collectionName || 'Apple Music',
            genre: r.primaryGenreName || 'Music',
            bpm: 120,
            key: 'AAC HQ',
            duration: 30,
            coverUrl: (r.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
            streamUrl: r.previewUrl,
            externalUrl: r.trackViewUrl,
            source: 'Apple Music',
            colors: ['#fb7185', '#e11d48', '#fbbf24'],
            isRemote: true,
            isLive: false,
            description: `Офіційне прев'ю Apple Music · ${r.collectionName || ''}`
          }));
        } else {
          throw new Error('Для Audius, Deezer та повного еквалайзера запустіть server.py');
        }
      }

      discoverTracks = items;
      discoverLoadedOnce = true;
      const sourceLabels = {
        audius: 'Audius (Повні треки)',
        deezer: 'Deezer (Чарти та фрагменти 30s)',
        itunes: 'Apple Music (Каталог)',
        radio: 'Онлайн Радіо (Прямий ефір)'
      };
      els.discoverResultInfo.textContent = `${sourceLabels[source] || source}: знайдено ${items.length} ${pluralizeTracks(items.length)}`;
      renderDiscoverGrid();
    } catch (err) {
      els.discoverResultInfo.textContent = 'Не вдалося завантажити список';
      els.discoverGrid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>Помилка підключення до майданчика</h3>
          <p>${escapeHtml(err.message)}</p>
        </div>
      `;
    }
  }

  function renderDiscoverGrid() {
    if (!els.discoverGrid) return;
    if (discoverTracks.length === 0) {
      els.discoverGrid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>Треків не знайдено</h3>
          <p>Спробуйте інший пошуковий запит або перемкніть платформу</p>
        </div>
      `;
      return;
    }

    els.discoverGrid.innerHTML = discoverTracks.map((t) => {
      const isActive = t.id === currentTrackId;
      const isLiked = favorites.has(t.id);
      const badgeText = t.isLive ? 'LIVE' : (t.isPreview ? `${t.source} · 30s` : t.source);
      return `
        <div class="discover-card ${isActive ? 'active' : ''}" data-discover-id="${escapeHtml(t.id)}">
          <div class="discover-cover">
            ${renderCoverHtml(t)}
            <span class="discover-badge">${escapeHtml(badgeText)}</span>
            <button class="discover-play-fab" data-discover-play="${escapeHtml(t.id)}" aria-label="Слухати">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>
            </button>
          </div>
          <div class="discover-card-meta">
            <strong title="${escapeHtml(t.title)}">${escapeHtml(t.title)}</strong>
            <span title="${escapeHtml(t.artist)}">${escapeHtml(t.artist)}</span>
          </div>
          <div class="discover-card-actions">
            <span class="discover-dur">${t.isLive ? 'LIVE' : formatTime(t.duration)}</span>
            <div class="discover-mini-btns">
              <button class="mini-action-btn" data-discover-queue="${escapeHtml(t.id)}" title="Додати в чергу" aria-label="Додати в чергу">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>
              </button>
              <button class="mini-action-btn ${isLiked ? 'liked' : ''}" data-discover-fav="${escapeHtml(t.id)}" title="В улюблені" aria-label="В улюблені">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
              </button>
              ${t.externalUrl ? `
                <a class="mini-action-btn" href="${escapeHtml(t.externalUrl)}" target="_blank" rel="noopener noreferrer" title="Відкрити на майданчику" aria-label="Відкрити на майданчику">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </a>
              ` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function loadEmbedUrl(rawUrl) {
    const urlStr = (rawUrl || '').trim();
    if (!urlStr) return;

    let embedHtml = '';
    try {
      const u = new URL(urlStr);
      const host = u.hostname.toLowerCase();

      if (host.includes('spotify.com')) {
        const match = u.pathname.match(/\/(track|album|playlist|artist|episode)\/([a-zA-Z0-9]+)/);
        if (match) {
          const embedSrc = `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator&theme=0`;
          embedHtml = `<iframe src="${embedSrc}" height="352" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>`;
        }
      } else if (host.includes('youtube.com') || host.includes('youtu.be')) {
        let videoId = u.searchParams.get('v');
        const listId = u.searchParams.get('list');
        if (!videoId && host.includes('youtu.be')) {
          videoId = u.pathname.replace('/', '');
        }
        if (listId && !videoId) {
          embedHtml = `<iframe src="https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(listId)}" height="420" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
        } else if (videoId) {
          embedHtml = `<iframe src="https://www.youtube.com/embed/${encodeURIComponent(videoId)}?autoplay=1" height="420" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
        }
      } else if (host.includes('soundcloud.com')) {
        const scSrc = `https://w.soundcloud.com/player/?url=${encodeURIComponent(urlStr)}&color=%23ff2a85&auto_play=true&hide_related=false&show_comments=false&show_user=true&show_reposts=false&visual=true`;
        embedHtml = `<iframe src="${scSrc}" height="380" allow="autoplay"></iframe>`;
      }
    } catch (_) {
      embedHtml = '';
    }

    if (!embedHtml) {
      showToast('Підтримуються посилання Spotify, YouTube та SoundCloud');
      return;
    }

    // Pause native synth/audio so embedded player audio doesn't clash
    if (Audio.getIsPlaying()) {
      Audio.pause();
      updatePlayingBodyClass(false);
    }

    els.embedFrameCard.innerHTML = embedHtml;
    showToast('Плеєр майданчика завантажено');
  }

  function switchView(viewName) {
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });
    document.querySelectorAll('.view').forEach((v) => {
      v.classList.toggle('active', v.id === `view-${viewName}`);
    });
    if (viewName === 'visualizer') {
      setTimeout(() => Viz.resizeCanvases(), 30);
    }
    if (viewName === 'discover' && !discoverLoadedOnce) {
      fetchDiscoverTracks(activePlatform, discoverQuery);
    }
    if (viewName === 'albums') {
      renderAlbumsView();
    }
    els.sidebar.classList.remove('open');
  }

  // Equalizer Setup
  function initEqualizerUI() {
    els.eqBands.innerHTML = EQ_LABELS.map((label, i) => `
      <div class="eq-band">
        <span class="eq-db" id="eq-db-${i}">0 dB</span>
        <div class="eq-fader-wrap">
          <input type="range" class="eq-fader" data-band="${i}" min="-12" max="12" step="0.5" value="0" aria-label="${label}" />
        </div>
        <span class="eq-freq">${label}</span>
      </div>
    `).join('');

    els.eqBands.addEventListener('input', (e) => {
      const input = e.target.closest('.eq-fader');
      if (!input) return;
      const band = Number(input.dataset.band);
      const val = Number(input.value);
      applyEqBand(band, val);
      document.querySelectorAll('#eq-presets .pill').forEach((p) => p.classList.remove('active'));
    });

    els.eqPresets.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill');
      if (!btn) return;
      const presetKey = btn.dataset.preset;
      const vals = EQ_PRESETS[presetKey];
      if (!vals) return;
      document.querySelectorAll('#eq-presets .pill').forEach((p) => p.classList.toggle('active', p === btn));
      vals.forEach((v, i) => {
        const slider = els.eqBands.querySelector(`.eq-fader[data-band="${i}"]`);
        if (slider) slider.value = v;
        applyEqBand(i, v);
      });
      showToast(`Преcет еквалайзера: ${btn.textContent}`);
    });

    els.fxFilterSlider.addEventListener('input', (e) => {
      const hz = Number(e.target.value);
      Audio.setFilterCutoff(hz);
      els.fxFilterVal.textContent = hz >= 1000 ? `${(hz / 1000).toFixed(1)} kHz` : `${hz} Hz`;
    });

    els.fxDelaySlider.addEventListener('input', (e) => {
      const mix = Number(e.target.value);
      Audio.setDelayMix(mix);
      els.fxDelayVal.textContent = `${Math.round((mix / 0.65) * 100)}%`;
    });

    els.fxSpeedSlider.addEventListener('input', (e) => {
      const rate = Number(e.target.value);
      Audio.setPlaybackSpeed(rate);
      els.fxSpeedVal.textContent = `${rate.toFixed(2)}x`;
    });

    els.fxResetBtn.addEventListener('click', () => {
      EQ_PRESETS.flat.forEach((v, i) => {
        const slider = els.eqBands.querySelector(`.eq-fader[data-band="${i}"]`);
        if (slider) slider.value = v;
        applyEqBand(i, v);
      });
      document.querySelectorAll('#eq-presets .pill').forEach((p) => {
        p.classList.toggle('active', p.dataset.preset === 'flat');
      });
      els.fxFilterSlider.value = 18000;
      els.fxFilterVal.textContent = '18.0 kHz';
      Audio.setFilterCutoff(18000);

      els.fxDelaySlider.value = 0.22;
      els.fxDelayVal.textContent = '34%';
      Audio.setDelayMix(0.22);

      els.fxSpeedSlider.value = 1.0;
      els.fxSpeedVal.textContent = '1.00x';
      Audio.setPlaybackSpeed(1.0);
      showToast('Налаштування студії скинуто');
    });
  }

  function applyEqBand(index, val) {
    eqValues[index] = val;
    Audio.setEqBand(index, val);
    const label = document.getElementById(`eq-db-${index}`);
    if (label) label.textContent = `${val > 0 ? '+' : ''}${val} dB`;
  }

  // Handle Local File Uploads
  function handleAudioFiles(fileList) {
    const audioFiles = Array.from(fileList).filter((f) => f.type.startsWith('audio/') || /\.(mp3|wav|ogg|flac|m4a)$/i.test(f.name));
    if (audioFiles.length === 0) {
      showToast('Оберіть аудіофайл формату MP3, WAV, OGG або FLAC');
      return;
    }

    const palettes = [
      ['#22d3ee', '#6366f1', '#f472b6'],
      ['#f43f5e', '#fb923c', '#facc15'],
      ['#34d399', '#06b6d4', '#818cf8']
    ];
    const styles = ['prism', 'orbital', 'waves', 'eclipse'];

    let firstAddedId = null;

    audioFiles.forEach((file, idx) => {
      const url = URL.createObjectURL(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, '');
      const id = `local-${Date.now()}-${idx}`;
      if (!firstAddedId) firstAddedId = id;

      const newTrack = {
        id,
        title: cleanName,
        artist: 'Локальний файл',
        album: 'Ваша бібліотека',
        genre: 'Local',
        source: 'Local',
        mood: ['night', 'energy'],
        bpm: 120,
        key: 'Hi-Res',
        duration: 180,
        colors: palettes[idx % palettes.length],
        artStyle: styles[idx % styles.length],
        description: `Локальний аудіофайл (${(file.size / (1024 * 1024)).toFixed(1)} MB), підключений до еквалайзера та візуалізатора SquadSound.`,
        isLocal: true,
        playMode: 'audio',
        url
      };

      // Probe real duration
      const probe = new Audio();
      probe.src = url;
      probe.addEventListener('loadedmetadata', () => {
        if (Number.isFinite(probe.duration)) {
          newTrack.duration = probe.duration;
          if (currentTrackId === newTrack.id) {
            els.totalTime.textContent = formatTime(newTrack.duration);
          }
          renderTracklists();
        }
      });

      localTracks.unshift(newTrack);
      tracks.unshift(newTrack);
    });

    els.localFilterPill.style.display = 'inline-block';
    updateSourcePillCounts();
    renderTracklists();
    if (firstAddedId) {
      selectAndPlayTrack(firstAddedId, true);
      showToast(`Додано ${audioFiles.length} ${audioFiles.length === 1 ? 'трек' : 'треки'} у бібліотеку`);
    }
  }

  // Seek Interaction
  function initSeekBar() {
    let dragging = false;

    function seekFromEvent(clientX) {
      const rect = els.seekBar.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const { duration } = Audio.getTimeState();
      if (duration > 0) {
        Audio.seek(ratio * duration);
      }
    }

    els.seekBar.addEventListener('mousedown', (e) => {
      dragging = true;
      seekFromEvent(e.clientX);
    });
    window.addEventListener('mousemove', (e) => {
      if (dragging) seekFromEvent(e.clientX);
    });
    window.addEventListener('mouseup', () => {
      dragging = false;
    });

    els.seekBar.addEventListener('touchstart', (e) => {
      dragging = true;
      if (e.touches[0]) seekFromEvent(e.touches[0].clientX);
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (dragging && e.touches[0]) seekFromEvent(e.touches[0].clientX);
    }, { passive: true });
    window.addEventListener('touchend', () => {
      dragging = false;
    });
  }

  // Bind All Events
  function bindEvents() {
    // Sidebar Navigation
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Mobile drawer
    els.mobileMenuBtn.addEventListener('click', () => els.sidebar.classList.add('open'));
    els.mobileCloseBtn.addEventListener('click', () => els.sidebar.classList.remove('open'));

    // Queue Drawer toggle
    els.queueToggleBtn.addEventListener('click', () => {
      els.appShell.classList.toggle('drawer-collapsed');
      setTimeout(() => Viz.resizeCanvases(), 310);
    });
    els.queueCloseBtn.addEventListener('click', () => {
      els.appShell.classList.add('drawer-collapsed');
      setTimeout(() => Viz.resizeCanvases(), 310);
    });

    // Quick Search Links (Sidebar)
    document.querySelectorAll('.mood-link[data-search-query]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = btn.dataset.searchQuery || '';
        els.searchInput.value = q;
        switchView('home');
        performGlobalSearch(q);
      });
    });

    // Vibes Grid Cards
    document.querySelectorAll('.vibe-card[data-search-query]').forEach((card) => {
      card.addEventListener('click', () => {
        const q = card.dataset.searchQuery || '';
        els.searchInput.value = q;
        performGlobalSearch(q);
      });
    });

    // Source Filter Pills
    els.genrePills.addEventListener('click', (e) => {
      const pill = e.target.closest('.pill[data-source]');
      if (!pill) return;
      activeSourceFilter = pill.dataset.source;
      els.genrePills.querySelectorAll('.pill[data-source]').forEach((p) => p.classList.toggle('active', p === pill));
      renderTracklists();
    });

    // Global Multi-Platform Search
    let searchDebounce = null;
    els.globalSearchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      clearTimeout(searchDebounce);
      switchView('home');
      performGlobalSearch(els.searchInput.value);
    });

    els.searchInput.addEventListener('input', (e) => {
      const val = e.target.value.trim();
      clearTimeout(searchDebounce);
      if (val.length >= 2) {
        searchDebounce = setTimeout(() => {
          switchView('home');
          performGlobalSearch(val);
        }, 700);
      } else if (val.length === 0 && currentSearchLabel !== '') {
        searchDebounce = setTimeout(() => performGlobalSearch(''), 400);
      }
    });

    // Tracklist & Favorites & Queue click delegation
    function handleTrackContainerClick(e) {
      const albumBtn = e.target.closest('[data-album-track]');
      if (albumBtn) {
        e.stopPropagation();
        openAlbumModal(albumBtn.dataset.albumTrack);
        return;
      }
      const favBtn = e.target.closest('[data-fav-id]');
      if (favBtn) {
        e.stopPropagation();
        toggleFavorite(favBtn.dataset.favId);
        return;
      }
      const row = e.target.closest('[data-track-id]');
      if (row) {
        selectAndPlayTrack(row.dataset.trackId, true);
      }
    }
    els.tracklist.addEventListener('click', handleTrackContainerClick);
    els.favoritesList.addEventListener('click', handleTrackContainerClick);
    els.queueList.addEventListener('click', handleTrackContainerClick);

    // My Albums
    els.createAlbumBtn.addEventListener('click', () => {
      els.albumCreateForm.hidden = false;
      els.createAlbumBtn.hidden = true;
      els.albumNameInput.focus();
    });

    els.albumCreateForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const album = createAlbum(els.albumNameInput.value);
      if (!album) {
        showToast('Введіть назву альбому');
        return;
      }
      els.albumNameInput.value = '';
      els.albumCreateForm.hidden = true;
      els.createAlbumBtn.hidden = false;
      renderAlbumsView();
      showToast(`Альбом «${album.name}» створено`);
    });

    els.albumsBackBtn.addEventListener('click', () => {
      activeAlbumId = null;
      renderAlbumsView();
    });

    els.albumDeleteBtn.addEventListener('click', () => {
      if (activeAlbumId) deleteAlbum(activeAlbumId);
    });

    els.albumPlayBtn.addEventListener('click', () => {
      const album = albums.find((a) => a.id === activeAlbumId);
      if (!album || album.tracks.length === 0) {
        showToast('Альбом порожній');
        return;
      }
      album.tracks.forEach((t) => ensureTrackInQueue(t, false));
      selectAndPlayTrack(album.tracks[0].id, true);
      showToast(`Грає альбом «${album.name}»`);
    });

    els.albumGrid.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-album-delete]');
      if (delBtn) {
        e.stopPropagation();
        deleteAlbum(delBtn.dataset.albumDelete);
        return;
      }
      const card = e.target.closest('[data-album-id]');
      if (card) {
        activeAlbumId = card.dataset.albumId;
        renderAlbumsView();
      }
    });

    els.albumTracklist.addEventListener('click', (e) => {
      const removeBtn = e.target.closest('[data-album-remove]');
      if (removeBtn) {
        e.stopPropagation();
        removeTrackFromAlbum(activeAlbumId, removeBtn.dataset.albumRemove);
        return;
      }
      const favBtn = e.target.closest('[data-fav-id]');
      if (favBtn) {
        e.stopPropagation();
        toggleFavorite(favBtn.dataset.favId);
        return;
      }
      const row = e.target.closest('[data-track-id]');
      if (row) {
        const track = findTrackAnywhere(row.dataset.trackId);
        if (track) ensureTrackInQueue(track, false);
        selectAndPlayTrack(row.dataset.trackId, true);
      }
    });

    // Album picker modal
    els.albumModalClose.addEventListener('click', closeAlbumModal);
    els.albumModal.addEventListener('click', (e) => {
      if (e.target === els.albumModal) closeAlbumModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !els.albumModal.hidden) closeAlbumModal();
    });

    els.albumModalList.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-pick-album]');
      if (!pick) return;
      const track = findTrackAnywhere(albumModalTrackId);
      const album = albums.find((a) => a.id === pick.dataset.pickAlbum);
      const added = addTrackToAlbum(pick.dataset.pickAlbum, track);
      closeAlbumModal();
      renderAlbumsView();
      showToast(added ? `Додано в «${album ? album.name : ''}»` : 'Цей трек вже є в альбомі');
    });

    els.albumModalCreate.addEventListener('submit', (e) => {
      e.preventDefault();
      const track = findTrackAnywhere(albumModalTrackId);
      const album = createAlbum(els.albumModalInput.value, track);
      if (!album) {
        showToast('Введіть назву альбому');
        return;
      }
      els.albumModalInput.value = '';
      closeAlbumModal();
      renderAlbumsView();
      showToast(`Створено «${album.name}» і додано трек`);
    });

    // Hero Controls
    els.heroPlayBtn.addEventListener('click', () => {
      const track = getTrackById(currentTrackId);
      if (track && track.playMode === 'embed') {
        selectAndPlayTrack(track.id, true);
        return;
      }
      const playing = Audio.toggle();
      updatePlayingBodyClass(playing);
    });
    els.heroNextBtn.addEventListener('click', () => playNext(false));
    els.heroFavBtn.addEventListener('click', () => toggleFavorite(currentTrackId));
    els.heroVizBtn.addEventListener('click', () => switchView('visualizer'));

    // Visualizer Mode Switcher
    els.vizModes.addEventListener('click', (e) => {
      const pill = e.target.closest('.pill');
      if (!pill) return;
      document.querySelectorAll('#viz-modes .pill').forEach((p) => p.classList.toggle('active', p === pill));
      Viz.setMode(pill.dataset.vizMode);
    });

    // Player Dock Controls
    els.playMainBtn.addEventListener('click', () => {
      const track = getTrackById(currentTrackId);
      if (track && track.playMode === 'embed') {
        selectAndPlayTrack(track.id, true);
        return;
      }
      const playing = Audio.toggle();
      updatePlayingBodyClass(playing);
    });
    els.nextBtn.addEventListener('click', () => playNext(false));
    els.prevBtn.addEventListener('click', playPrev);
    els.playerFavBtn.addEventListener('click', () => toggleFavorite(currentTrackId));
    els.playerVizShortcut.addEventListener('click', () => switchView('visualizer'));

    els.shuffleBtn.addEventListener('click', () => {
      isShuffle = !isShuffle;
      els.shuffleBtn.classList.toggle('active', isShuffle);
      showToast(isShuffle ? 'Перемішування увімкнено' : 'Перемішування вимкнено');
    });

    els.repeatBtn.addEventListener('click', () => {
      const order = ['all', 'one', 'off'];
      repeatMode = order[(order.indexOf(repeatMode) + 1) % order.length];
      els.repeatBtn.classList.toggle('active', repeatMode !== 'off');
      const labels = { all: 'Повтор плейліста', one: 'Повтор одного треку', off: 'Повтор вимкнено' };
      showToast(labels[repeatMode]);
    });

    els.volumeSlider.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      if (isMuted && val > 0) {
        isMuted = false;
        els.muteBtn.classList.remove('muted');
        Audio.setMuted(false);
      }
      Audio.setVolume(val);
    });

    els.muteBtn.addEventListener('click', () => {
      isMuted = !isMuted;
      els.muteBtn.classList.toggle('muted', isMuted);
      Audio.setMuted(isMuted);
    });

    // Audio Engine Callbacks
    Audio.onTimeUpdate((cur, dur) => {
      const track = getTrackById(currentTrackId);
      els.currentTime.textContent = formatTime(cur);
      if (track && track.isLive) {
        els.totalTime.textContent = 'LIVE';
        els.seekFill.style.width = '100%';
        els.seekThumb.style.left = '100%';
      } else {
        els.totalTime.textContent = formatTime(dur);
        const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
        els.seekFill.style.width = `${pct}%`;
        els.seekThumb.style.left = `${pct}%`;
      }
    });

    Audio.onEnded(() => playNext(true));
    Audio.onError(() => {
      updatePlayingBodyClass(false);
      showToast('Не вдалося відтворити потік із цього джерела — спробуйте інший трек');
    });

    // Discover Platforms Events
    els.platformTabs.addEventListener('click', (e) => {
      const tab = e.target.closest('.platform-tab');
      if (!tab) return;
      const source = tab.dataset.source;
      document.querySelectorAll('.platform-tab').forEach((t) => t.classList.toggle('active', t === tab));

      if (source === 'embed') {
        els.discoverStreamArea.style.display = 'none';
        els.embedPanel.style.display = 'block';
      } else {
        els.embedPanel.style.display = 'none';
        els.discoverStreamArea.style.display = 'block';
        fetchDiscoverTracks(source, els.discoverSearchInput.value.trim());
      }
    });

    els.discoverSearchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      fetchDiscoverTracks(activePlatform, els.discoverSearchInput.value.trim());
    });

    els.discoverQuickTags.addEventListener('click', (e) => {
      const chip = e.target.closest('.pill');
      if (!chip) return;
      const q = chip.dataset.q || '';
      els.discoverSearchInput.value = q;
      fetchDiscoverTracks(activePlatform, q);
    });

    els.discoverGrid.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      const favBtn = e.target.closest('[data-discover-fav]');
      if (favBtn) {
        e.stopPropagation();
        const item = discoverTracks.find((t) => t.id === favBtn.dataset.discoverFav);
        if (item) toggleFavorite(item.id, item);
        return;
      }
      const queueBtn = e.target.closest('[data-discover-queue]');
      if (queueBtn) {
        e.stopPropagation();
        const item = discoverTracks.find((t) => t.id === queueBtn.dataset.discoverQueue);
        if (item) ensureTrackInQueue(item, true);
        return;
      }
      const card = e.target.closest('[data-discover-id]');
      if (card) {
        const item = discoverTracks.find((t) => t.id === card.dataset.discoverId);
        if (item) {
          ensureTrackInQueue(item, false);
          selectAndPlayTrack(item.id, true);
          renderDiscoverGrid();
        }
      }
    });

    els.embedForm.addEventListener('submit', (e) => {
      e.preventDefault();
      loadEmbedUrl(els.embedUrlInput.value);
    });

    els.embedExamples.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill');
      if (!btn) return;
      els.embedUrlInput.value = btn.dataset.url;
      loadEmbedUrl(btn.dataset.url);
    });

    // Upload & Drag-and-Drop
    els.uploadTriggerBtn.addEventListener('click', () => els.fileUploadInput.click());
    els.fileUploadInput.addEventListener('change', (e) => {
      if (e.target.files.length) handleAudioFiles(e.target.files);
      e.target.value = '';
    });

    let dragCounter = 0;
    window.addEventListener('dragenter', (e) => {
      e.preventDefault();
      dragCounter++;
      els.dropOverlay.classList.add('active');
    });
    window.addEventListener('dragleave', (e) => {
      e.preventDefault();
      dragCounter--;
      if (dragCounter <= 0) {
        dragCounter = 0;
        els.dropOverlay.classList.remove('active');
      }
    });
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', (e) => {
      e.preventDefault();
      dragCounter = 0;
      els.dropOverlay.classList.remove('active');
      if (e.dataTransfer && e.dataTransfer.files.length) {
        handleAudioFiles(e.dataTransfer.files);
      }
    });

    // Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement ? document.activeElement.tagName : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Escape') document.activeElement.blur();
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        const playing = Audio.toggle();
        updatePlayingBodyClass(playing);
      } else if (e.key === '/') {
        e.preventDefault();
        els.searchInput.focus();
      } else if (e.key.toLowerCase() === 'm') {
        els.muteBtn.click();
      } else if (e.key.toLowerCase() === 's') {
        els.shuffleBtn.click();
      } else if (e.key.toLowerCase() === 'r') {
        els.repeatBtn.click();
      } else if (e.key === 'ArrowRight') {
        const { currentTime } = Audio.getTimeState();
        Audio.seek(currentTime + 5);
      } else if (e.key === 'ArrowLeft') {
        const { currentTime } = Audio.getTimeState();
        Audio.seek(currentTime - 5);
      }
    });
  }

  function init() {
    initEqualizerUI();
    initSeekBar();
    bindEvents();
    Viz.init();
    els.repeatBtn.classList.add('active');
    renderTracklists();
    renderAlbumsView();
    performGlobalSearch('');
  }

  document.addEventListener('DOMContentLoaded', init);
})();

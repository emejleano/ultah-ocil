(function () {
  'use strict';

  /* ========================================================================
     1. Background Music ("I See the Light - Tangled") + Cute Web Audio SFX
     ======================================================================== */
  var audioCtx = null;
  var musicPlaying = false;
  var musicTimer = null;
  var fadeTimer = null;
  var noteIndex = 0;
  var bgAudio = document.getElementById('bg-music');

  // Fallback music-box melody if MP3 fails to load
  var MELODY = [
    [261.63, 280], [261.63, 180], [293.66, 460], [261.63, 460], [349.23, 460], [329.63, 860],
    [261.63, 280], [261.63, 180], [293.66, 460], [261.63, 460], [392.00, 460], [349.23, 860],
    [261.63, 280], [261.63, 180], [523.25, 460], [440.00, 460], [349.23, 460], [329.63, 460], [293.66, 760],
    [466.16, 280], [466.16, 180], [440.00, 460], [349.23, 460], [392.00, 460], [349.23, 960]
  ];

  function ensureAudio() {
    if (!audioCtx) {
      var AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playTone(freq, durationMs, type, volume) {
    var ctx = ensureAudio();
    if (!ctx) return;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(volume || 0.12, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000 + 0.02);
  }

  function playSparkleSfx() {
    playTone(587.33, 120, 'sine', 0.12);
    setTimeout(function () { playTone(783.99, 140, 'sine', 0.12); }, 70);
    setTimeout(function () { playTone(1046.5, 220, 'sine', 0.12); }, 140);
  }

  function playPopSfx() {
    playTone(440, 90, 'sine', 0.1);
    setTimeout(function () { playTone(660, 120, 'triangle', 0.1); }, 45);
  }

  function scheduleNextNote() {
    if (!musicPlaying) return;
    var pair = MELODY[noteIndex % MELODY.length];
    playTone(pair[0], pair[1] * 0.9, 'triangle', 0.1);
    noteIndex++;
    musicTimer = setTimeout(scheduleNextNote, pair[1]);
  }

  var musicBtn = document.getElementById('floating-music-btn');
  var musicLabel = document.getElementById('music-label');
  var musicIcon = document.getElementById('music-icon');

  function fadeInBgAudio() {
    if (!bgAudio) return;
    if (fadeTimer) clearInterval(fadeTimer);
    bgAudio.volume = 0.05;
    fadeTimer = setInterval(function () {
      if (!bgAudio || !musicPlaying) {
        clearInterval(fadeTimer);
        return;
      }
      if (bgAudio.volume < 0.72) {
        bgAudio.volume = Math.min(0.75, bgAudio.volume + 0.07);
      } else {
        clearInterval(fadeTimer);
      }
    }, 120);
  }

  function setMusicState(playing) {
    musicPlaying = playing;
    if (musicTimer) clearTimeout(musicTimer);
    if (fadeTimer) clearInterval(fadeTimer);

    if (playing) {
      if (bgAudio) {
        var playPromise = bgAudio.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise.then(function () {
            fadeInBgAudio();
          }).catch(function () {
            ensureAudio();
            scheduleNextNote();
          });
        } else {
          fadeInBgAudio();
        }
      } else {
        ensureAudio();
        scheduleNextNote();
      }
      if (musicLabel) musicLabel.textContent = 'Pause 🏮';
      if (musicIcon) musicIcon.textContent = 'graphic_eq';
    } else {
      if (bgAudio && !bgAudio.paused) bgAudio.pause();
      if (musicLabel) musicLabel.textContent = 'I See the Light';
      if (musicIcon) musicIcon.textContent = 'music_note';
    }
  }

  if (musicBtn) {
    musicBtn.addEventListener('click', function () {
      setMusicState(!musicPlaying);
    });
  }

  /* ========================================================================
     2. Canvas Particle FX (Confetti, Hearts, Webs, Lanterns)
     ======================================================================== */
  var fxCanvas = document.getElementById('fx-canvas');
  var fxCtx = fxCanvas ? fxCanvas.getContext('2d') : null;
  var particles = [];
  var fxRunning = false;

  function resizeFxCanvas() {
    if (!fxCanvas) return;
    fxCanvas.width = window.innerWidth;
    fxCanvas.height = window.innerHeight;
  }
  resizeFxCanvas();
  window.addEventListener('resize', resizeFxCanvas);

  var CONFETTI_COLORS = ['#D91B6E', '#FE81A6', '#FFB1C4', '#FFB703', '#71DD7B', '#FFFFFF'];

  function spawnBurst(originX, originY, count, mode) {
    if (!fxCanvas) return;
    var cx = originX !== undefined ? originX : fxCanvas.width / 2;
    var cy = originY !== undefined ? originY : fxCanvas.height / 2;
    var total = count || 42;
    for (var i = 0; i < total; i++) {
      var angle = Math.random() * Math.PI * 2;
      var speed = mode === 'lantern' ? (1.2 + Math.random() * 2.2) : (3 + Math.random() * 8);
      particles.push({
        x: mode === 'lantern' ? Math.random() * fxCanvas.width : cx,
        y: mode === 'lantern' ? fxCanvas.height + 20 : cy,
        vx: mode === 'lantern' ? (Math.random() - 0.5) * 1.2 : Math.cos(angle) * speed,
        vy: mode === 'lantern' ? -(1.8 + Math.random() * 2.2) : Math.sin(angle) * speed - 3.5,
        size: mode === 'lantern' ? (16 + Math.random() * 10) : (6 + Math.random() * 7),
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        gravity: mode === 'lantern' ? -0.01 : 0.22,
        life: 1,
        decay: mode === 'lantern' ? 0.005 : 0.012,
        mode: mode || (Math.random() > 0.65 ? 'heart' : 'confetti')
      });
    }
    if (!fxRunning) {
      fxRunning = true;
      requestAnimationFrame(renderFx);
    }
  }

  function drawHeart(ctx, x, y, size, color, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    var s = size * 0.55;
    ctx.moveTo(0, s);
    ctx.bezierCurveTo(-s * 2, -s * 0.5, -s * 1.1, -s * 2, 0, -s * 0.7);
    ctx.bezierCurveTo(s * 1.1, -s * 2, s * 2, -s * 0.5, 0, s);
    ctx.fill();
    ctx.restore();
  }

  function renderFx() {
    if (!fxCtx || !fxCanvas) return;
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.rotation += p.vRot;
      p.life -= p.decay;

      if (p.life <= 0 || p.y > fxCanvas.height + 60 || p.y < -80) {
        particles.splice(i, 1);
        continue;
      }

      fxCtx.save();
      fxCtx.globalAlpha = Math.max(0, p.life);
      if (p.mode === 'heart') {
        drawHeart(fxCtx, p.x, p.y, p.size, p.color, p.rotation);
      } else if (p.mode === 'lantern') {
        fxCtx.font = p.size + 'px sans-serif';
        fxCtx.fillText('🏮', p.x, p.y);
      } else if (p.mode === 'web') {
        fxCtx.font = p.size + 'px sans-serif';
        fxCtx.fillText('🕸️', p.x, p.y);
      } else {
        fxCtx.translate(p.x, p.y);
        fxCtx.rotate(p.rotation);
        fxCtx.fillStyle = p.color;
        fxCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      }
      fxCtx.restore();
    }

    if (particles.length > 0) {
      requestAnimationFrame(renderFx);
    } else {
      fxRunning = false;
      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    }
  }

  /* ========================================================================
     3. Toast Helper & Ambient Background Floaters
     ======================================================================== */
  var toastBox = document.getElementById('toast-box');
  var toastTimer = null;
  function showToast(msg) {
    if (!toastBox) return;
    toastBox.textContent = msg;
    toastBox.removeAttribute('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastBox.setAttribute('hidden', '');
    }, 2600);
  }

  var bgContainer = document.getElementById('floating-bg-elements');
  var stabilized = false;
  setInterval(function () {
    if (!bgContainer || document.hidden) return;
    if (bgContainer.children.length > 12) return;
    var el = document.createElement('span');
    el.className = 'bg-floater';
    var icons = stabilized ? ['💖', '🌸', '✨', '👑', '🍓'] : ['🕸️', '💖', '✨', '🍓', '👑'];
    el.textContent = icons[Math.floor(Math.random() * icons.length)];
    el.style.left = (Math.random() * 92 + 4) + '%';
    el.style.fontSize = (16 + Math.random() * 14) + 'px';
    el.style.animationDuration = (7 + Math.random() * 5) + 's';
    bgContainer.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 12500);
  }, 1300);

  /* ========================================================================
     4. 3D Gift Box Surprise Intro
     ======================================================================== */
  var introOverlay = document.getElementById('surprise-intro');
  var giftBox3d = document.getElementById('gift-box-3d');
  var openGiftBtn = document.getElementById('open-gift-btn');
  var openGiftCta = document.getElementById('open-gift-cta');
  var openGiftMuteCta = document.getElementById('open-gift-mute-cta');
  var introOpened = false;

  function openSurpriseIntro(withMusic) {
    if (introOpened) return;
    introOpened = true;
    if (giftBox3d) giftBox3d.classList.add('opened');
    playSparkleSfx();
    spawnBurst(window.innerWidth / 2, window.innerHeight / 2, 70);
    if (withMusic) {
      setMusicState(true);
    }
    setTimeout(function () {
      if (introOverlay) {
        introOverlay.classList.add('intro-leaving');
        setTimeout(function () {
          introOverlay.setAttribute('hidden', '');
          spawnBurst(window.innerWidth / 2, window.innerHeight * 0.3, 45, 'heart');
        }, 550);
      }
    }, 750);
  }

  if (openGiftBtn) openGiftBtn.addEventListener('click', function () { openSurpriseIntro(true); });
  if (openGiftCta) openGiftCta.addEventListener('click', function () { openSurpriseIntro(true); });
  if (openGiftMuteCta) openGiftMuteCta.addEventListener('click', function () { openSurpriseIntro(false); });

  /* ========================================================================
     5. Doomsday Incursion Stabilizer Header
     ======================================================================== */
  var stabilizeBtn = document.getElementById('stabilize-universe-btn');
  var stabilizeLabel = document.getElementById('stabilize-btn-label');
  var bannerText = document.getElementById('doomsday-banner-text');
  var badge = document.getElementById('doomsday-badge');
  var badgeIcon = document.getElementById('doomsday-badge-icon');
  var badgeText = document.getElementById('doomsday-badge-text');
  var stabilityBar = document.getElementById('stability-bar');

  if (stabilizeBtn) {
    stabilizeBtn.addEventListener('click', function () {
      stabilized = !stabilized;
      playSparkleSfx();
      if (stabilized) {
        stabilizeLabel.textContent = 'Aman! 💖';
        bannerText.textContent = 'Timeline 100% stabil berkat cinta untuk Florentina!';
        badgeText.textContent = 'TIMELINE-AMAN';
        badgeIcon.textContent = 'verified';
        badge.classList.remove('bg-light-primary-container', 'text-light-on-primary-container');
        badge.classList.add('bg-light-tertiary-container', 'text-light-on-tertiary-container');
        if (stabilityBar) stabilityBar.style.width = '100%';
        spawnBurst(window.innerWidth / 2, 80, 50, 'heart');
        showToast('Semesta berhasil distabilkan dengan cinta! 💖');
      } else {
        stabilizeLabel.textContent = 'Stabilkan';
        bannerText.textContent = 'Semesta hampir runtuh, tapi cintaku ke Florentina tetap 100%!';
        badgeText.textContent = 'DOOMSDAY-2026';
        badgeIcon.textContent = 'warning';
        badge.classList.add('bg-light-primary-container', 'text-light-on-primary-container');
        badge.classList.remove('bg-light-tertiary-container', 'text-light-on-tertiary-container');
        if (stabilityBar) stabilityBar.style.width = '50%';
      }
    });
  }

  /* ========================================================================
     6. Hero 3D Parallax Tilt Card & Love Tap Counter
     ======================================================================== */
  var heroCard = document.getElementById('hero-3d-card');
  if (heroCard) {
    heroCard.addEventListener('pointermove', function (e) {
      var rect = heroCard.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width;
      var y = (e.clientY - rect.top) / rect.height;
      var rotateY = (x - 0.5) * 16;
      var rotateX = (0.5 - y) * 16;
      heroCard.style.transform = 'rotateX(' + rotateX.toFixed(2) + 'deg) rotateY(' + rotateY.toFixed(2) + 'deg) scale(1.01)';
      heroCard.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      heroCard.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    });
    heroCard.addEventListener('pointerleave', function () {
      heroCard.style.transform = 'rotateX(0deg) rotateY(0deg) scale(1)';
    });
  }

  var heroLoveBtn = document.getElementById('hero-kiss-tap');
  var heroLoveCountEl = document.getElementById('hero-love-count');
  var heroLoveCount = Number(localStorage.getItem('florentina_hero_love') || 0);
  if (heroLoveCountEl) heroLoveCountEl.textContent = heroLoveCount;

  if (heroLoveBtn) {
    heroLoveBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      heroLoveCount++;
      localStorage.setItem('florentina_hero_love', String(heroLoveCount));
      if (heroLoveCountEl) heroLoveCountEl.textContent = heroLoveCount;
      playPopSfx();
      spawnBurst(e.clientX, e.clientY, 14, 'heart');
    });
  }

  var heroPartyBtn = document.getElementById('hero-party-btn');
  var floatingConfettiBtn = document.getElementById('floating-confetti-btn');
  function triggerParty(e) {
    playSparkleSfx();
    var rect = e && e.currentTarget ? e.currentTarget.getBoundingClientRect() : null;
    var x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    var y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
    spawnBurst(x, y, 55);
  }
  if (heroPartyBtn) heroPartyBtn.addEventListener('click', triggerParty);
  if (floatingConfettiBtn) floatingConfettiBtn.addEventListener('click', triggerParty);

  /* ========================================================================
     7. Interactive 3D Birthday Cake Candles (+ Microphone Blow Detection!)
     ======================================================================== */
  var candles = document.querySelectorAll('.candle-3d');
  var blowAllBtn = document.getElementById('blow-all-candles-btn');
  var blowMicBtn = document.getElementById('blow-mic-btn');
  var blowMicLabel = document.getElementById('blow-mic-label');
  var micMeterWrap = document.getElementById('mic-meter-wrap');
  var micLevelBar = document.getElementById('mic-level-bar');
  var micStatusText = document.getElementById('mic-status-text');
  var relightBtn = document.getElementById('relight-candles-btn');
  var wishBanner = document.getElementById('cake-wish-banner');
  var wishText = document.getElementById('cake-wish-text');

  var micActive = false;
  var micStream = null;
  var micLoopId = null;
  var lastMicBlowTime = 0;

  var WISH_MESSAGES = [
    'Semoga semua impian Florentina tahun ini terkabul satu per satu — terutama bahagia terus bareng aku!',
    'Happy Birthday Princess! Semoga rezekinya lancar, sehat selalu, dan makin disayang di semua semesta!',
    'Dari Spider-Verse sampai Istana Disney, semua berharap hari-harimu selalu semanis kue stroberi!'
  ];

  function stopMicListening() {
    micActive = false;
    if (micLoopId) cancelAnimationFrame(micLoopId);
    micLoopId = null;
    if (micStream) {
      micStream.getTracks().forEach(function (track) { track.stop(); });
      micStream = null;
    }
    candles.forEach(function (c) { c.classList.remove('blowing'); });
    if (micMeterWrap) micMeterWrap.setAttribute('hidden', '');
    if (micLevelBar) micLevelBar.style.width = '0%';
    if (blowMicLabel) blowMicLabel.textContent = 'Tiup Pakai Mic';
  }

  function checkAllCandlesBlown() {
    var remaining = document.querySelectorAll('.candle-3d.lit').length;
    if (remaining === 0) {
      stopMicListening();
      if (wishBanner) {
        if (wishText) {
          wishText.textContent = WISH_MESSAGES[Math.floor(Math.random() * WISH_MESSAGES.length)];
        }
        wishBanner.removeAttribute('hidden');
      }
      if (blowAllBtn) blowAllBtn.setAttribute('hidden', '');
      if (blowMicBtn) blowMicBtn.setAttribute('hidden', '');
      if (relightBtn) relightBtn.removeAttribute('hidden');
      playSparkleSfx();
      spawnBurst(window.innerWidth / 2, window.innerHeight * 0.45, 75);
      showToast('Yeay! Permintaan ulang tahun terkirim ke semesta! ✨');
    }
  }

  function blowCandle(candle) {
    if (!candle.classList.contains('lit')) return;
    candle.classList.remove('lit', 'blowing');
    candle.classList.add('just-blown');
    playPopSfx();
    setTimeout(function () {
      candle.classList.remove('just-blown');
    }, 850);
    checkAllCandlesBlown();
  }

  candles.forEach(function (c) {
    c.addEventListener('click', function () {
      blowCandle(c);
    });
  });

  if (blowAllBtn) {
    blowAllBtn.addEventListener('click', function () {
      candles.forEach(function (c, idx) {
        setTimeout(function () { blowCandle(c); }, idx * 90);
      });
    });
  }

  if (blowMicBtn) {
    blowMicBtn.addEventListener('click', function () {
      if (micActive) {
        stopMicListening();
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showToast('Browser tidak mendukung mikrofon — pakai tombol tiup aja ya! 🎂');
        return;
      }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        var ctx = ensureAudio();
        if (!ctx) {
          stream.getTracks().forEach(function (t) { t.stop(); });
          return;
        }
        micStream = stream;
        micActive = true;
        if (micMeterWrap) micMeterWrap.removeAttribute('hidden');
        if (blowMicLabel) blowMicLabel.textContent = 'Matikan Mic';
        if (micStatusText) micStatusText.textContent = 'Tiup kencang ke arah mic sekarang! 💨';

        var source = ctx.createMediaStreamSource(stream);
        var analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        var data = new Uint8Array(analyser.frequencyBinCount);

        function monitorBlow() {
          if (!micActive) return;
          analyser.getByteFrequencyData(data);
          var sum = 0;
          var lowBins = Math.min(24, data.length);
          for (var i = 0; i < lowBins; i++) sum += data[i];
          var avg = sum / lowBins;
          var pct = Math.min(100, Math.round((avg / 110) * 100));
          if (micLevelBar) micLevelBar.style.width = pct + '%';

          if (avg > 42) {
            candles.forEach(function (c) { if (c.classList.contains('lit')) c.classList.add('blowing'); });
            var now = performance.now();
            if (now - lastMicBlowTime > 260) {
              var litCandle = document.querySelector('.candle-3d.lit');
              if (litCandle) {
                blowCandle(litCandle);
                lastMicBlowTime = now;
              }
            }
          } else {
            candles.forEach(function (c) { c.classList.remove('blowing'); });
          }
          micLoopId = requestAnimationFrame(monitorBlow);
        }
        monitorBlow();
      }).catch(function () {
        showToast('Izin mic belum aktif — silakan tap lilin atau tombol Tiup Semua! 🎂');
      });
    });
  }

  if (relightBtn) {
    relightBtn.addEventListener('click', function () {
      candles.forEach(function (c) { c.classList.add('lit'); });
      if (wishBanner) wishBanner.setAttribute('hidden', '');
      if (relightBtn) relightBtn.setAttribute('hidden', '');
      if (blowAllBtn) blowAllBtn.removeAttribute('hidden');
      if (blowMicBtn) blowMicBtn.removeAttribute('hidden');
      playPopSfx();
    });
  }

  /* ========================================================================
     8. Multiverse Tabs & Action Buttons + 3D Character Flip Cards
     ======================================================================== */
  var tabs = document.querySelectorAll('.universe-tab');
  var panels = document.querySelectorAll('.universe-panel');

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var targetId = tab.getAttribute('aria-controls');
      playPopSfx();
      tabs.forEach(function (t) {
        t.setAttribute('aria-selected', 'false');
        t.setAttribute('tabindex', '-1');
        t.classList.remove('bg-light-primary', 'text-light-on-primary');
        t.classList.add('text-light-on-surface-variant');
      });
      tab.setAttribute('aria-selected', 'true');
      tab.setAttribute('tabindex', '0');
      tab.classList.add('bg-light-primary', 'text-light-on-primary');
      tab.classList.remove('text-light-on-surface-variant');
      panels.forEach(function (panel) {
        if (panel.id === targetId) panel.removeAttribute('hidden');
        else panel.setAttribute('hidden', '');
      });
    });
  });

  var shootWebBtn = document.getElementById('shoot-web-btn');
  var launchLanternBtn = document.getElementById('launch-lantern-btn');
  var heartShieldBtn = document.getElementById('heart-shield-btn');

  if (shootWebBtn) {
    shootWebBtn.addEventListener('click', function (e) {
      playPopSfx();
      var r = shootWebBtn.getBoundingClientRect();
      spawnBurst(r.left + r.width / 2, r.top, 26, 'web');
      spawnBurst(r.left + r.width / 2, r.top, 20, 'heart');
      showToast('Thwip! Jaring cinta mendarat ke hati Florentina! 🕸️❤️');
    });
  }

  if (launchLanternBtn) {
    launchLanternBtn.addEventListener('click', function () {
      playSparkleSfx();
      spawnBurst(window.innerWidth / 2, window.innerHeight, 22, 'lantern');
      showToast('Lentera harapan diterbangkan untuk ulang tahunmu! 🏮✨');
    });
  }

  if (heartShieldBtn) {
    heartShieldBtn.addEventListener('click', function () {
      playSparkleSfx();
      spawnBurst(window.innerWidth / 2, window.innerHeight / 2, 55, 'heart');
      showToast('Perisai Cinta Pink aktif! Doomsday gagal total! 🛡️💖');
    });
  }

  document.querySelectorAll('.flip-card').forEach(function (card) {
    function toggleFlip() {
      card.classList.toggle('is-flipped');
      playPopSfx();
    }
    card.addEventListener('click', toggleFlip);
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleFlip();
      }
    });
  });

  /* ========================================================================
     9. Mini-Game: Tangkap Kue & Hati Sebelum Doomsday!
     ======================================================================== */
  var gameCanvas = document.getElementById('catch-game-canvas');
  var gameCtx = gameCanvas ? gameCanvas.getContext('2d') : null;
  var gameOverlay = document.getElementById('game-overlay');
  var gameOverlayEmoji = document.getElementById('game-overlay-emoji');
  var gameOverlayTitle = document.getElementById('game-overlay-title');
  var gameOverlayDesc = document.getElementById('game-overlay-desc');
  var startGameBtn = document.getElementById('start-game-btn');
  var gameScoreEl = document.getElementById('game-score');
  var gameRewardCard = document.getElementById('game-reward-card');

  var gameActive = false;
  var gameScore = 0;
  var TARGET_SCORE = 15;
  var basketX = 240;
  var basketW = 76;
  var items = [];
  var lastSpawn = 0;
  var gameLoopId = null;

  var ITEM_TYPES = [
    { emoji: '🍓', pts: 2, good: true },
    { emoji: '🍰', pts: 2, good: true },
    { emoji: '💖', pts: 1, good: true },
    { emoji: '👑', pts: 3, good: true },
    { emoji: '☄️', pts: -2, good: false }
  ];

  function startCatchGame() {
    if (!gameCanvas || !gameCtx) return;
    gameScore = 0;
    items = [];
    basketX = gameCanvas.width / 2;
    if (gameScoreEl) gameScoreEl.textContent = '0';
    if (gameOverlay) gameOverlay.setAttribute('hidden', '');
    gameActive = true;
    lastSpawn = performance.now();
    playSparkleSfx();
    gameLoopId = requestAnimationFrame(stepGame);
  }

  function endCatchGame(won) {
    gameActive = false;
    if (gameLoopId) cancelAnimationFrame(gameLoopId);
    if (gameOverlay) gameOverlay.removeAttribute('hidden');
    if (won) {
      if (gameOverlayEmoji) gameOverlayEmoji.textContent = '🎉👑🎟️';
      if (gameOverlayTitle) gameOverlayTitle.textContent = 'Menang! Florentina Jago Banget!';
      if (gameOverlayDesc) gameOverlayDesc.textContent = 'Voucher Rahasia di bawah sudah terbuka buat kamu!';
      if (startGameBtn) startGameBtn.textContent = 'Main Lagi';
      if (gameRewardCard) gameRewardCard.removeAttribute('hidden');
      playSparkleSfx();
      spawnBurst(window.innerWidth / 2, window.innerHeight * 0.5, 65);
    }
  }

  function stepGame(now) {
    if (!gameActive || !gameCtx || !gameCanvas) return;

    if (now - lastSpawn > 580) {
      var pick = ITEM_TYPES[Math.floor(Math.random() * ITEM_TYPES.length)];
      items.push({
        x: 24 + Math.random() * (gameCanvas.width - 48),
        y: -20,
        speed: 2.1 + Math.random() * 1.9,
        emoji: pick.emoji,
        pts: pick.pts,
        good: pick.good
      });
      lastSpawn = now;
    }

    gameCtx.clearRect(0, 0, gameCanvas.width, gameCanvas.height);

    // Draw Basket
    var by = gameCanvas.height - 34;
    gameCtx.fillStyle = '#D91B6E';
    gameCtx.strokeStyle = '#8E0044';
    gameCtx.lineWidth = 3;
    gameCtx.beginPath();
    gameCtx.roundRect(basketX - basketW / 2, by, basketW, 24, 12);
    gameCtx.fill();
    gameCtx.stroke();
    gameCtx.font = '16px sans-serif';
    gameCtx.textAlign = 'center';
    gameCtx.textBaseline = 'middle';
    gameCtx.fillText('🕸️💖', basketX, by + 12);

    // Update & Draw Falling Items
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      it.y += it.speed;

      gameCtx.font = '26px sans-serif';
      gameCtx.fillText(it.emoji, it.x, it.y);

      // Collision check
      if (it.y >= by - 8 && it.y <= by + 26 && Math.abs(it.x - basketX) <= basketW / 2 + 10) {
        gameScore = Math.max(0, gameScore + it.pts);
        if (gameScoreEl) gameScoreEl.textContent = String(gameScore);
        if (it.good) {
          playPopSfx();
        } else {
          playTone(150, 140, 'sawtooth', 0.08);
          showToast('Aduh kena meteor! Untung ada perisai cinta! ☄️');
        }
        items.splice(i, 1);
        if (gameScore >= TARGET_SCORE) {
          endCatchGame(true);
          return;
        }
        continue;
      }

      if (it.y > gameCanvas.height + 30) {
        items.splice(i, 1);
      }
    }

    gameLoopId = requestAnimationFrame(stepGame);
  }

  if (gameCanvas) {
    function moveBasket(clientX) {
      var rect = gameCanvas.getBoundingClientRect();
      var ratio = gameCanvas.width / rect.width;
      var x = (clientX - rect.left) * ratio;
      basketX = Math.max(basketW / 2, Math.min(gameCanvas.width - basketW / 2, x));
    }
    gameCanvas.addEventListener('pointermove', function (e) {
      if (gameActive) moveBasket(e.clientX);
    });
    gameCanvas.addEventListener('pointerdown', function (e) {
      if (gameActive) moveBasket(e.clientX);
    });
  }

  window.addEventListener('keydown', function (e) {
    if (!gameActive || !gameCanvas) return;
    if (e.key === 'ArrowLeft') basketX = Math.max(basketW / 2, basketX - 28);
    if (e.key === 'ArrowRight') basketX = Math.min(gameCanvas.width - basketW / 2, basketX + 28);
  });

  if (startGameBtn) startGameBtn.addEventListener('click', startCatchGame);

  /* ========================================================================
     10. Scrapbook Memories (23 Real Photos: 3D Deck + Filter Grid + Lightbox)
     ======================================================================== */
  var MEMORIES = [
    {
      id: 'cosplay_spidey',
      img: 'images/cosplay_spiderman.jpg',
      code: 'EARTH-65 // SPIDER-VERSE',
      tag: 'SPIDER-VERSE',
      cat: 'marvel',
      title: 'Cosplay Spider-Man & Gwen!',
      story: 'Duo Spider-Verse paling gemes! Pakai kostum Spider-Man & Ghost-Spider di depan poster Across the Spider-Verse.',
      likes: 99
    },
    {
      id: 'nonton_spidey',
      img: 'images/nonton_spiderman.jpg',
      code: 'EARTH-199999 // BIOSKOP',
      tag: 'BRAND NEW DAY',
      cat: 'marvel',
      title: 'Tembak Jaring di Bioskop!',
      story: 'Pose thwip andalan Florentina di depan poster Spider-Man: Brand New Day!',
      likes: 45
    },
    {
      id: 'nonton_doom',
      img: 'images/nonton_doomsday.jpg',
      code: 'EARTH-DOOM // AVENGERS',
      tag: 'DOOMSDAY',
      cat: 'marvel',
      title: 'Siap Menghadapi Doomsday!',
      story: 'Biar kata Avengers: Doomsday datang, kita berdua tetap kompak nunjuk poster sambil senyum manis.',
      likes: 52
    },
    {
      id: 'm_676',
      img: 'images/6161438784835229676.jpg',
      code: 'EARTH-616 // NOW SHOWING',
      tag: 'SPIDER-DATE',
      cat: 'marvel',
      title: 'Movie Date Spider-Man',
      story: 'Satu lagi pose jaring andalan sebelum masuk studio bareng!',
      likes: 38
    },
    {
      id: 'm_688',
      img: 'images/6161438784835229688.jpg',
      code: 'DOOM-02 // INCURSION',
      tag: 'DOOMSDAY',
      cat: 'marvel',
      title: 'Ekspresi Heboh Doomsday!',
      story: 'Ekspresi kaget paling lucu di depan poster Doctor Doom!',
      likes: 41
    },
    {
      id: 'm_686',
      img: 'images/6161438784835229686.jpg',
      code: 'MILESTONE // BUKET PINK',
      tag: 'SPESIAL',
      cat: 'sweet',
      title: 'Buket Pink & Semangat!',
      story: 'Momen manis bareng buket bunga pink dan catatan penuh dukungan buat Florentina!',
      likes: 88
    },
    {
      id: 'm_687',
      img: 'images/6161438784835229687.jpg',
      code: 'PRINCESS // PROUD MOMENT',
      tag: 'GEMES',
      cat: 'sweet',
      title: 'Senyum Bahagia & Buket',
      story: 'Salah satu senyum paling tulus Florentina waktu pegang buket pink dan sticky notes!',
      likes: 76
    },
    {
      id: 'm_675',
      img: 'images/6161438784835229675.jpg',
      code: 'DISNEY // PASTEL KITCHEN',
      tag: 'PRINCESS',
      cat: 'sweet',
      title: 'Princess di Dapur Pastel',
      story: 'Cantik banget pakai dress kuning di dapur pastel lucu sambil pegang gelas ungu!',
      likes: 64
    },
    {
      id: 'm_683',
      img: 'images/6161438784835229683.jpg',
      code: 'BEACH-01 // PANTAI',
      tag: 'PANTAI',
      cat: 'beach',
      title: 'Pose Kocak di Pantai',
      story: 'Saling tunjuk dengan ekspresi paling random dan lucu di pinggir pantai!',
      likes: 47
    },
    {
      id: 'm_681',
      img: 'images/6161438784835229681.jpg',
      code: 'BEACH-02 // LAUTAN',
      tag: 'PANTAI',
      cat: 'beach',
      title: 'Main Air di Tepi Laut',
      story: 'Menikmati angin laut yang tenang sambil main air pantai.',
      likes: 33
    },
    {
      id: 'm_682',
      img: 'images/6161438784835229682.jpg',
      code: 'BEACH-03 // AYUNAN PINK',
      tag: 'AYUNAN',
      cat: 'beach',
      title: 'Ayunan Pink di Atas Laut',
      story: 'Duduki ayunan pink di atas air jernih dengan pemandangan pulau di kejauhan!',
      likes: 58
    },
    {
      id: 'm_685',
      img: 'images/6161438784835229685.jpg',
      code: 'BEACH-04 // SANTAI',
      tag: 'AYUNAN',
      cat: 'beach',
      title: 'Main Ayunan Tepi Pantai',
      story: 'Momen tenang main ayunan di atas air laut sambil menikmati suasana pantai.',
      likes: 39
    },
    {
      id: 'm_684',
      img: 'images/6161438784835229684.jpg',
      code: 'BEACH-05 // KARANG',
      tag: 'PANTAI',
      cat: 'beach',
      title: 'Duduk Cantik di Karang',
      story: 'Menatap ke arah laut dan dermaga dari bebatuan karang pinggir pantai.',
      likes: 44
    },
    {
      id: 'm_690',
      img: 'images/6161438784835229690.jpg',
      code: 'BEACH-06 // DERMAGA',
      tag: 'PANTAI',
      cat: 'beach',
      title: 'Candid Pinggir Pantai',
      story: 'Foto candid super estetik dengan latar perahu dan dermaga kayu.',
      likes: 40
    },
    {
      id: 'm_679',
      img: 'images/6161438784835229679.jpg',
      code: 'NIGHT // ROTI O DATE',
      tag: 'NGEDATE',
      cat: 'sweet',
      title: 'Nongkrong Malam & Roti O',
      story: 'Malem-malem jajan Roti O dan es kopi bareng, sederhana tapi selalu seru!',
      likes: 42
    },
    {
      id: 'm_680',
      img: 'images/6161438784835229680.jpg',
      code: 'CAFE // NEON PINK',
      tag: 'NGEDATE',
      cat: 'sweet',
      title: 'Baju Kotak Pink & Neon',
      story: 'Florentina pose peace gemes di depan lampu neon kafe!',
      likes: 51
    },
    {
      id: 'm_671',
      img: 'images/6161438784835229671.jpg',
      code: 'SELFIE // KACAMATA KEMBAR',
      tag: 'GEMES',
      cat: 'sweet',
      title: 'Duo Kacamata & Pipi Gemes',
      story: 'Sama-sama pakai kacamata dan gaya pipi tembem yang bikin gemes!',
      likes: 49
    },
    {
      id: 'm_673',
      img: 'images/6161438784835229673.jpg',
      code: 'SELFIE // CEMBERUT LUCU',
      tag: 'GEMES',
      cat: 'sweet',
      title: 'Pose Cemberut Bareng',
      story: 'Lomba pose manyun paling lucu sambil nunggu pesanan datang.',
      likes: 37
    },
    {
      id: 'm_674',
      img: 'images/6161438784835229674.jpg',
      code: 'SELFIE // WINK!',
      tag: 'PRINCESS',
      cat: 'sweet',
      title: 'Kedipan Manis Florentina',
      story: 'Satu kedipan manis yang bikin hari langsung cerah 100%!',
      likes: 63
    },
    {
      id: 'm_672',
      img: 'images/6161438784835229672.jpg',
      code: 'SCRAPBOOK // KOLASE',
      tag: 'KOLASE',
      cat: 'sweet',
      title: 'Kolase Momen Random Kita',
      story: 'Kumpulan foto random: naik motor pakai helm, sate, kamera, sampai pose kocak berdua!',
      likes: 72
    },
    {
      id: 'm_691',
      img: 'images/6161438784835229691.jpg',
      code: '26.12.19 // HALAMAN',
      tag: 'GEMES',
      cat: 'sweet',
      title: 'Colek Pipi 0.5x!',
      story: 'Selfie 0.5x di halaman sambil colek pipi Florentina yang lagi senyum manis.',
      likes: 55
    },
    {
      id: 'm_692',
      img: 'images/6161438784835229692.jpg',
      code: '26.12.19 // LESEHAN',
      tag: 'MAKAN BAKSO',
      cat: 'beach',
      title: 'Ngebakso Lesehan Bareng',
      story: 'Makan bakso lesehan di tikar hijau aja udah berasa paling bahagia kalau bareng kamu!',
      likes: 46
    },
    {
      id: 'm_693',
      img: 'images/6161438784835229693.jpg',
      code: '26.12.19 // COZY HOME',
      tag: 'GEMES',
      cat: 'sweet',
      title: 'Selfie Santai Berdua',
      story: 'Ekspresi santai penuh kehangatan saat lagi kumpul bareng.',
      likes: 50
    }
  ];

  function getMemoryLikes(mem) {
    var saved = localStorage.getItem('florentina_like_' + mem.id);
    return saved ? Number(saved) : mem.likes;
  }

  function addMemoryLike(mem) {
    var next = getMemoryLikes(mem) + 1;
    localStorage.setItem('florentina_like_' + mem.id, String(next));
    return next;
  }

  // 3D Memory Deck Controls
  var deckIdx = 0;
  var deckCard = document.getElementById('deck-active-card');
  var deckImg = document.getElementById('deck-img');
  var deckTag = document.getElementById('deck-tag');
  var deckTitle = document.getElementById('deck-title');
  var deckStory = document.getElementById('deck-story');
  var deckCounter = document.getElementById('deck-counter');
  var deckPrevBtn = document.getElementById('deck-prev-btn');
  var deckNextBtn = document.getElementById('deck-next-btn');
  var deckShuffleBtn = document.getElementById('deck-shuffle-btn');

  function renderDeckCard(direction) {
    var mem = MEMORIES[deckIdx];
    if (!mem || !deckCard) return;
    if (direction) {
      deckCard.classList.add(direction === 'next' ? 'flip-next' : 'flip-prev');
      setTimeout(function () {
        deckCard.classList.remove('flip-next', 'flip-prev');
      }, 220);
    }
    if (deckImg) {
      deckImg.src = mem.img;
      deckImg.alt = mem.title;
    }
    if (deckTag) deckTag.textContent = mem.tag;
    if (deckTitle) deckTitle.textContent = mem.title;
    if (deckStory) deckStory.textContent = mem.story;
    if (deckCounter) deckCounter.textContent = (deckIdx + 1) + ' / ' + MEMORIES.length;
  }

  if (deckPrevBtn) {
    deckPrevBtn.addEventListener('click', function () {
      deckIdx = (deckIdx - 1 + MEMORIES.length) % MEMORIES.length;
      playPopSfx();
      renderDeckCard('prev');
    });
  }
  if (deckNextBtn) {
    deckNextBtn.addEventListener('click', function () {
      deckIdx = (deckIdx + 1) % MEMORIES.length;
      playPopSfx();
      renderDeckCard('next');
    });
  }
  if (deckShuffleBtn) {
    deckShuffleBtn.addEventListener('click', function () {
      var nextIdx = Math.floor(Math.random() * MEMORIES.length);
      if (nextIdx === deckIdx && MEMORIES.length > 1) nextIdx = (deckIdx + 1) % MEMORIES.length;
      deckIdx = nextIdx;
      playSparkleSfx();
      renderDeckCard('next');
    });
  }
  if (deckCard) {
    deckCard.addEventListener('click', function () {
      openLightbox(deckIdx);
    });
  }

  // Dynamic Polaroid Grid
  var memoriesGrid = document.getElementById('memories-grid');
  var currentFilter = 'all';

  function renderMemoriesGrid(filter) {
    if (!memoriesGrid) return;
    currentFilter = filter || 'all';
    memoriesGrid.innerHTML = '';

    MEMORIES.forEach(function (mem, idx) {
      if (currentFilter !== 'all' && mem.cat !== currentFilter) return;
      var card = document.createElement('div');
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.className = 'memory-card polaroid-3d rounded-md bg-light-surface-container-lowest text-light-on-surface border-2 border-light-outline-variant p-2 shadow-sm flex flex-col gap-1.5';

      var imgWrap = document.createElement('div');
      imgWrap.className = 'w-full aspect-[4/3] rounded-sm overflow-hidden bg-light-surface-container';
      var img = document.createElement('img');
      img.src = mem.img;
      img.alt = mem.title;
      img.loading = 'lazy';
      img.className = 'w-full h-full object-cover object-top';
      imgWrap.appendChild(img);

      var metaRow = document.createElement('div');
      metaRow.className = 'flex items-center justify-between gap-1 pt-0.5';
      var tagEl = document.createElement('span');
      tagEl.className = 'font-mono text-[10px] text-light-primary truncate';
      tagEl.textContent = mem.tag;

      var likeBtn = document.createElement('button');
      likeBtn.type = 'button';
      likeBtn.className = 'inline-flex items-center gap-0.5 rounded-full bg-light-surface-container px-2 py-0.5 font-mono text-[11px] text-light-primary hover:scale-110 transition-transform shrink-0';
      likeBtn.innerHTML = '<span>💖</span><span class="like-count">' + getMemoryLikes(mem) + '</span>';
      likeBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var updated = addMemoryLike(mem);
        var countSpan = likeBtn.querySelector('.like-count');
        if (countSpan) countSpan.textContent = String(updated);
        playPopSfx();
        spawnBurst(e.clientX, e.clientY, 10, 'heart');
      });

      metaRow.appendChild(tagEl);
      metaRow.appendChild(likeBtn);

      var titleEl = document.createElement('h3');
      titleEl.className = 'font-title text-[13px] leading-tight text-light-on-surface line-clamp-2';
      titleEl.textContent = mem.title;

      card.appendChild(imgWrap);
      card.appendChild(metaRow);
      card.appendChild(titleEl);

      card.addEventListener('click', function () {
        openLightbox(idx);
      });
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(idx);
        }
      });

      memoriesGrid.appendChild(card);
    });
  }

  document.querySelectorAll('.gallery-filter-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.gallery-filter-btn').forEach(function (b) {
        b.classList.remove('active');
      });
      btn.classList.add('active');
      playPopSfx();
      renderMemoriesGrid(btn.getAttribute('data-filter'));
    });
  });

  // Lightbox Modal with Prev / Next Navigation
  var memoryModal = document.getElementById('memory-modal');
  var closeMemoryBtn = document.getElementById('close-memory-modal');
  var modalTitle = document.getElementById('modal-memory-title');
  var modalCode = document.getElementById('modal-memory-code');
  var modalImg = document.getElementById('modal-memory-img');
  var modalStory = document.getElementById('modal-memory-story');
  var modalPrevBtn = document.getElementById('modal-prev-btn');
  var modalNextBtn = document.getElementById('modal-next-btn');
  var modalLikeBtn = document.getElementById('modal-like-btn');
  var modalLikeCount = document.getElementById('modal-like-count');
  var activeLightboxIdx = 0;

  function openLightbox(idx) {
    activeLightboxIdx = (idx + MEMORIES.length) % MEMORIES.length;
    var mem = MEMORIES[activeLightboxIdx];
    if (!mem || !memoryModal) return;
    modalCode.textContent = mem.code + ' (' + (activeLightboxIdx + 1) + '/' + MEMORIES.length + ')';
    modalImg.src = mem.img;
    modalImg.alt = mem.title;
    modalTitle.textContent = mem.title;
    modalStory.textContent = mem.story;
    if (modalLikeCount) modalLikeCount.textContent = String(getMemoryLikes(mem));
    memoryModal.removeAttribute('hidden');
    playPopSfx();
  }

  if (modalPrevBtn) {
    modalPrevBtn.addEventListener('click', function () {
      openLightbox(activeLightboxIdx - 1);
    });
  }
  if (modalNextBtn) {
    modalNextBtn.addEventListener('click', function () {
      openLightbox(activeLightboxIdx + 1);
    });
  }
  if (modalLikeBtn) {
    modalLikeBtn.addEventListener('click', function (e) {
      var mem = MEMORIES[activeLightboxIdx];
      if (!mem) return;
      var updated = addMemoryLike(mem);
      if (modalLikeCount) modalLikeCount.textContent = String(updated);
      playPopSfx();
      spawnBurst(e.clientX, e.clientY, 14, 'heart');
      renderMemoriesGrid(currentFilter);
    });
  }

  if (closeMemoryBtn) {
    closeMemoryBtn.addEventListener('click', function () {
      memoryModal.setAttribute('hidden', '');
    });
  }
  if (memoryModal) {
    memoryModal.addEventListener('click', function (e) {
      if (e.target === memoryModal) memoryModal.setAttribute('hidden', '');
    });
  }

  window.addEventListener('keydown', function (e) {
    if (!memoryModal || memoryModal.hasAttribute('hidden')) return;
    if (e.key === 'ArrowLeft') openLightbox(activeLightboxIdx - 1);
    if (e.key === 'ArrowRight') openLightbox(activeLightboxIdx + 1);
    if (e.key === 'Escape') memoryModal.setAttribute('hidden', '');
  });

  renderDeckCard();
  renderMemoriesGrid('all');

  /* ========================================================================
     11. 3D Wax-Sealed Love Letter Modal
     ======================================================================== */
  var letterModal = document.getElementById('letter-modal');
  var heroLetterBtn = document.getElementById('hero-open-letter-btn');
  var vaultLetterBtn = document.getElementById('vault-open-letter-btn');
  var closeLetterBtn = document.getElementById('close-letter-modal');
  var envelope3d = document.getElementById('envelope-3d');
  var envelopeContainer = document.getElementById('envelope-container');
  var waxSealBtn = document.getElementById('wax-seal-btn');
  var letterContentBody = document.getElementById('letter-content-body');
  var hugBtn = document.getElementById('letter-hug-btn');
  var hugCounterEl = document.getElementById('hug-counter');

  var hugCount = Number(localStorage.getItem('florentina_hugs') || 0);
  if (hugCounterEl) hugCounterEl.textContent = String(hugCount);

  function openLetter() {
    if (envelope3d) envelope3d.classList.remove('open');
    if (envelopeContainer) envelopeContainer.removeAttribute('hidden');
    if (letterContentBody) letterContentBody.setAttribute('hidden', '');
    letterModal.removeAttribute('hidden');
    playPopSfx();
  }

  function closeLetter() {
    letterModal.setAttribute('hidden', '');
  }

  if (waxSealBtn) {
    waxSealBtn.addEventListener('click', function () {
      if (envelope3d) envelope3d.classList.add('open');
      playSparkleSfx();
      setTimeout(function () {
        if (envelopeContainer) envelopeContainer.setAttribute('hidden', '');
        if (letterContentBody) letterContentBody.removeAttribute('hidden');
        spawnBurst(window.innerWidth / 2, window.innerHeight / 2, 40, 'heart');
      }, 520);
    });
  }

  if (hugBtn) {
    hugBtn.addEventListener('click', function () {
      hugCount++;
      localStorage.setItem('florentina_hugs', String(hugCount));
      if (hugCounterEl) hugCounterEl.textContent = String(hugCount);
      playSparkleSfx();
      spawnBurst(window.innerWidth / 2, window.innerHeight / 2, 50, 'heart');
      showToast('Pelukan ke-' + hugCount + ' disimpan di hati Florentina! 💖');
    });
  }

  if (heroLetterBtn) heroLetterBtn.addEventListener('click', openLetter);
  if (vaultLetterBtn) vaultLetterBtn.addEventListener('click', openLetter);
  if (closeLetterBtn) closeLetterBtn.addEventListener('click', closeLetter);
  if (letterModal) {
    letterModal.addEventListener('click', function (e) {
      if (e.target === letterModal) closeLetter();
    });
  }

  /* ========================================================================
     12. Mini Relationship Counter (Sejak 23 Mei 2024) & Love Jar Sticky Notes
     ======================================================================== */
  var loveDaysEl = document.getElementById('love-days-count');
  var loveClockEl = document.getElementById('love-clock-count');
  var ANNIVERSARY_MS = new Date('2024-05-23T00:00:00+07:00').getTime();

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function updateLoveCounter() {
    var diff = Math.max(0, Date.now() - ANNIVERSARY_MS);
    var totalSeconds = Math.floor(diff / 1000);
    var days = Math.floor(totalSeconds / 86400);
    var hours = Math.floor((totalSeconds % 86400) / 3600);
    var minutes = Math.floor((totalSeconds % 3600) / 60);
    var seconds = totalSeconds % 60;
    if (loveDaysEl) loveDaysEl.textContent = String(days);
    if (loveClockEl) {
      loveClockEl.textContent = pad2(hours) + 'j ' + pad2(minutes) + 'm ' + pad2(seconds) + 'd';
    }
  }
  updateLoveCounter();
  setInterval(updateLoveCounter, 1000);

  var LOVE_NOTES = [
    '“Senyum kamu waktu lagi excited (apalagi di depan poster Marvel!) selalu jadi moodbooster nomor satu buat aku.”',
    '“Suka banget lihat kamu cosplay Ghost-Spider — beneran Spider-Princess paling keren di semua semesta!”',
    '“Terima kasih sudah selalu bertahan, berjuang, dan hebat sampai titik ini. Aku bangga banget sama kamu.”',
    '“Bahkan momen sederhana kayak makan bakso lesehan atau beli Roti O malam-malam pun selalu jadi spesial kalau bareng kamu.”',
    '“Kedipan mata dan gaya pipi gemes kamu itu senjata paling ampuh yang langsung bikin aku kalah total.”',
    '“Dari 23 Mei 2024 sampai hari ini, setiap hari bareng kamu adalah petualangan favoritku.”',
    '“Kamu itu kombinasi paling langka: tangguh kayak superhero, tapi manis dan lembut kayak Disney Princess.”',
    '“Kalau suatu hari kamu capek, ingat ya ada aku yang selalu siap peluk dan dengerin semua ceritamu.”',
    '“Pose thwip Spider-Man kamu di bioskop selalu kelihatan menggemaskan 1000%!”',
    '“Ingat momen buket bunga pink penuh sticky notes? Semoga semangat baik di sana selalu nemenin kamu seumur hidup.”',
    '“Mau lagi di pantai naik ayunan pink atau di kafe lampu neon, tempat paling nyaman tetap di sebelah kamu.”',
    '“Gaya cemberut lucu kamu waktu lagi nunggu makanan itu selalu bikin pengen nyubit pipi!”',
    '“Nggak ada Doomsday atau canon event apa pun yang bisa ngalahin rasa sayangku ke Florentina Natalia Anggraeni.”',
    '“Semoga di umur yang baru, semua langkahmu dimudahkan dan tawa kamu nggak pernah berkurang.”',
    '“Terima kasih sudah memilihku sejak 23 Mei 2024 dan tetap bertahan sampai sekarang.”',
    '“I love you in every universe — kemarin, hari ini, ulang tahunmu ini, dan di semua timeline berikutnya! 💖”'
  ];

  var loveJarBtn = document.getElementById('love-jar-btn');
  var loveJar3d = document.getElementById('love-jar-3d');
  var drawNoteBtn = document.getElementById('draw-note-btn');
  var loveJarCard = document.getElementById('love-jar-note-card');
  var loveJarCounter = document.getElementById('love-jar-counter');
  var loveJarText = document.getElementById('love-jar-text');
  var currentNoteIdx = 0;

  function pullLoveNote(e) {
    currentNoteIdx = (currentNoteIdx + 1) % LOVE_NOTES.length;
    playSparkleSfx();
    if (loveJar3d) {
      loveJar3d.classList.remove('shaking');
      void loveJar3d.offsetWidth;
      loveJar3d.classList.add('shaking');
    }
    if (loveJarCard) {
      loveJarCard.classList.toggle('note-pink');
    }
    if (loveJarCounter) {
      loveJarCounter.textContent = 'Catatan #' + (currentNoteIdx + 1) + ' / ' + LOVE_NOTES.length;
    }
    if (loveJarText) {
      loveJarText.textContent = LOVE_NOTES[currentNoteIdx];
    }
    var rx = e && e.clientX ? e.clientX : window.innerWidth / 2;
    var ry = e && e.clientY ? e.clientY : window.innerHeight * 0.6;
    spawnBurst(rx, ry, 16, 'heart');
  }

  if (loveJarBtn) loveJarBtn.addEventListener('click', pullLoveNote);
  if (drawNoteBtn) drawNoteBtn.addEventListener('click', pullLoveNote);
})();

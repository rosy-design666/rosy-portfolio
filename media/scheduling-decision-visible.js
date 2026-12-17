(() => {
  function insertDecisionFilm() {
    const gallery = document.getElementById('interaction-gallery');
    if (!gallery || document.getElementById('decision-film')) return;
    const section = document.createElement('section');
    section.id = 'decision-film';
    section.setAttribute('aria-label', '预约冲突的设计思考演示视频');
    section.innerHTML = `<div class="film-shell">
      <div class="film-player">
        <video playsinline muted preload="none" aria-label="预约冲突三种方案比较与验证，54 秒">你的浏览器不支持视频播放。</video>
        <div class="film-controls" aria-label="视频播放控制">
          <button class="film-toggle" type="button" aria-label="播放视频">播放</button>
          <span class="film-time" aria-live="off">00:00 / 00:54</span>
          <input class="film-seek" type="range" min="0" max="53.9" step="0.01" value="0" aria-label="视频播放位置">
        </div>
        <button class="film-fullscreen" type="button" aria-label="全屏观看设计演示">全屏观看 ⛶</button>
      </div>
      <div class="film-copy">
        <span class="film-eyebrow">FEATURED CASE · 设计思考</span>
        <h3>预约出现冲突，<br><span>下一步怎么走？</span></h3>
        <p>对比三种处理方式，选择“提示冲突并推荐可用时段”。</p>
        <div class="film-note">滑动进入后静音播放 · 约 54 秒</div>
      </div>
    </div>`;
    gallery.prepend(section);
    const video = section.querySelector('video');
    const player = section.querySelector('.film-player');
    const shell = section.querySelector('.film-shell');
    const fullButton = section.querySelector('.film-fullscreen');
    const toggle = section.querySelector('.film-toggle');
    const seek = section.querySelector('.film-seek');
    const time = section.querySelector('.film-time');
    let userPaused = false;
    let inView = false;
    let visibleRatio = 0;
    let enterTimer;
    let videoReady = false;
    let loadFailed = false;
    let loading = false;
    const formatTime = seconds => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
    function updateControls() {
      if (!videoReady) return;
      const duration = Number.isFinite(video.duration) ? video.duration : 53.9;
      seek.max = String(duration);
      seek.value = String(Math.min(video.currentTime, duration));
      seek.style.setProperty('--film-progress', `${video.currentTime / duration * 100}%`);
      time.textContent = `${formatTime(video.currentTime)} / ${formatTime(Math.ceil(duration))}`;
      toggle.textContent = video.paused ? '播放' : '暂停';
      toggle.setAttribute('aria-label', video.paused ? '播放视频' : '暂停视频');
    }
    async function loadVideo() {
      if (videoReady || loading) return;
      loading = true;
      loadFailed = false;
      video.poster = './media/scheduling-decision-poster.png';
      toggle.disabled = true;
      seek.disabled = true;
      toggle.textContent = '加载中';
      time.textContent = '正在准备视频…';
      try {
        video.src = await window.loadDecisionVideo();
        video.load();
      } catch {
        loadFailed = true;
        toggle.disabled = false;
        toggle.textContent = '重试';
        toggle.setAttribute('aria-label', '重新加载视频');
        time.textContent = '视频加载失败';
      } finally {
        loading = false;
      }
    }
    video.addEventListener('loadedmetadata', () => {
      videoReady = true;
      toggle.disabled = false;
      seek.disabled = false;
      updateControls();
      syncPlayback();
    });
    toggle.addEventListener('click', () => {
      if (loadFailed || !videoReady) { loadVideo(); return; }
      if (video.paused) { userPaused = false; video.play().catch(() => {}); }
      else { userPaused = true; video.pause(); }
    });
    video.addEventListener('click', () => toggle.click());
    seek.addEventListener('input', () => { if (videoReady) { video.currentTime = Number(seek.value); updateControls(); } });
    for (const name of ['loadedmetadata', 'timeupdate', 'seeked', 'play', 'pause', 'ended']) video.addEventListener(name, updateControls);
    const warmup = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      warmup.disconnect();
      loadVideo();
    }, { rootMargin: '420px 0px' });
    warmup.observe(section);
    const overlay = document.createElement('div');
    overlay.className = 'film-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', '全屏观看设计演示');
    function exitTheater() {
      if (player.parentElement !== overlay) return;
      shell.prepend(player);
      overlay.remove();
      document.body.classList.remove('film-no-scroll');
      fullButton.textContent = '全屏观看 ⛶';
      fullButton.setAttribute('aria-label', '全屏观看设计演示');
      syncPlayback();
    }
    fullButton.addEventListener('click', async () => {
      if (player.parentElement === overlay) { exitTheater(); return; }
      if (document.fullscreenElement === player) { await document.exitFullscreen(); return; }
      try {
        if (player.requestFullscreen) await player.requestFullscreen();
        else throw new Error('Fullscreen unavailable');
      } catch {
        overlay.append(player);
        document.body.append(overlay);
        document.body.classList.add('film-no-scroll');
        fullButton.textContent = '退出全屏 ×';
        fullButton.setAttribute('aria-label', '退出全屏观看');
      }
      if (videoReady && video.paused && !userPaused) video.play().catch(() => {});
    });
    document.addEventListener('fullscreenchange', () => {
      const active = document.fullscreenElement === player;
      fullButton.textContent = active ? '退出全屏 ×' : '全屏观看 ⛶';
      fullButton.setAttribute('aria-label', active ? '退出全屏观看' : '全屏观看设计演示');
      syncPlayback();
    });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') exitTheater(); });
    function syncPlayback() {
      const fullscreen = document.fullscreenElement === player || player.parentElement === overlay;
      if (document.hidden || (!inView && !fullscreen)) {
        video.pause();
        return;
      }
      if (videoReady && !userPaused && video.paused) {
        if (video.ended) video.currentTime = 0;
        video.play().catch(() => {});
      }
    }

    function updateVisibility() {
      clearTimeout(enterTimer);
      if (document.hidden || visibleRatio < 0.4) {
        inView = false;
        syncPlayback();
      } else if (!inView && visibleRatio >= 0.55) {
        // A short visit while scrolling past should not start the video.
        enterTimer = setTimeout(() => {
          inView = true;
          loadVideo();
          syncPlayback();
        }, 250);
      }
    }

    const visibility = new IntersectionObserver(([entry]) => {
      visibleRatio = entry.intersectionRatio;
      updateVisibility();
    }, { threshold: [0.4, 0.55], rootMargin: '-76px 0px 0px' });
    document.addEventListener('visibilitychange', updateVisibility);
    visibility.observe(video);
  }
  insertDecisionFilm();
  const root = document.getElementById('root');
  if (root) new MutationObserver(insertDecisionFilm).observe(root, {childList:true,subtree:true});
})();

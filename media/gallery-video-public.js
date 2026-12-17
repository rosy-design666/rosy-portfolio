(() => {
  const url = './media/scheduling-decision.mp4';
  const poster = './media/mobile-case/13.webp';
  // The hover preview starts on the recording's first conflict interaction.
  const previewStart = 7.6;
  const previewEnd = 19.8;
  const videos = new Set();
  let mediaSource, hovering = false, visible = false, syncing = false;
  let stage, fallbackCard, hoverTarget, loading = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dialog = document.createElement('dialog');
  dialog.id = 'gallery-video-dialog';
  dialog.setAttribute('aria-label', '移动端预约设计演示视频');
  dialog.innerHTML = `<div class="gallery-video-header"><span>移动端预约 · 设计思考演示</span><button class="gallery-video-close" type="button" aria-label="关闭视频弹窗">关闭 ×</button></div><video class="gallery-video-large" playsinline muted aria-label="预约冲突的三种设计方案演示"></video><div class="gallery-video-controls"><button class="gallery-video-toggle" type="button">播放</button><span class="gallery-video-time">00:00 / 00:54</span><input class="gallery-video-seek" type="range" min="0" max="53.9" step="0.01" value="0" aria-label="弹窗视频播放位置"><button class="gallery-video-expand" type="button">全屏</button></div>`;
  document.body.append(dialog);
  const large = dialog.querySelector('video');
  const toggle = dialog.querySelector('.gallery-video-toggle');
  const seek = dialog.querySelector('.gallery-video-seek');
  const time = dialog.querySelector('.gallery-video-time');
  const hover = document.createElement('div');
  hover.id = 'gallery-video-hover';
  hover.innerHTML = `<video muted playsinline preload="auto" aria-hidden="true"></video>`;
  document.body.append(hover);
  const hoverVideo = hover.querySelector('video');
  hoverVideo.muted = true;
  hoverVideo.addEventListener('loadedmetadata', () => {
    if (hovering) startHoverPlayback();
  });
  hoverVideo.addEventListener('timeupdate', () => {
    if (hoverVideo.currentTime >= previewEnd) hoverVideo.currentTime = previewStart;
  });
  // The WebGL gallery reads this video's frames into its first card texture.
  const textureVideo = makePreview('gallery-video-texture-source');
  window.galleryVideoSource = textureVideo;
  const format = n => `${String(Math.floor(n / 60)).padStart(2,'0')}:${String(Math.floor(n % 60)).padStart(2,'0')}`;
  const safePlay = v => v.play().catch(() => {});
  function makePreview(className) {
    const video = document.createElement('video');
    video.className = className;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.poster = poster;
    video.setAttribute('aria-hidden', 'true');
    if (mediaSource) video.src = mediaSource;
    videos.add(video);
    return video;
  }
  function refreshPlayback() {
    for (const video of videos) {
      const showing = video === textureVideo ? !fallbackCard : video === fallbackCard?.querySelector('video');
      if (mediaSource && showing && visible && !dialog.open && !document.hidden && !reduced.matches) safePlay(video);
      else video.pause();
    }
    if (!hovering || dialog.open || document.hidden) hoverVideo.pause();
    else if (hoverVideo.paused && hoverVideo.readyState >= 1) safePlay(hoverVideo);
  }
  function startHoverPlayback() {
    if (hoverVideo.readyState < 1) return;
    hoverVideo.currentTime = previewStart;
    refreshPlayback();
  }
  async function load() {
    if (loading || mediaSource) return;
    loading = true;
    try {
      mediaSource = await window.loadDecisionVideo();
    } catch {
      mediaSource = url;
    } finally {
      loading = false;
    }
    for (const video of videos) video.src = mediaSource;
    hoverVideo.src = mediaSource;
    large.src = mediaSource;
    refreshPlayback();
  }
  function updateControls() {
    if (!Number.isFinite(large.duration)) return;
    seek.max = String(large.duration);
    seek.value = String(large.currentTime);
    time.textContent = `${format(large.currentTime)} / ${format(Math.ceil(large.duration))}`;
    toggle.textContent = large.paused ? '播放' : '暂停';
  }
  ['loadedmetadata','timeupdate','seeked','pause','play'].forEach(name => large.addEventListener(name, updateControls));
  seek.addEventListener('input', () => { if (Number.isFinite(large.duration)) { large.currentTime = Number(seek.value); updateControls(); } });
  toggle.addEventListener('click', () => large.paused ? safePlay(large) : large.pause());
  large.addEventListener('click', () => toggle.click());
  dialog.querySelector('.gallery-video-close').addEventListener('click', () => dialog.close());
  dialog.querySelector('.gallery-video-expand').addEventListener('click', () => {
    if (document.fullscreenElement === dialog) document.exitFullscreen();
    else dialog.requestFullscreen?.().catch(() => {});
  });
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  let waitForPointerExit = false;
  dialog.addEventListener('close', () => {
    large.pause();
    waitForPointerExit = true;
    hideHover();
    refreshPlayback();
  });
  function openDialog() {
    if (dialog.open) return;
    load();
    const preview = hovering ? hoverVideo : fallbackCard?.querySelector('video') || textureVideo;
    dialog.showModal();
    hideHover();
    refreshPlayback();
    if (mediaSource) {
      if (large.readyState >= 1) large.currentTime = preview?.currentTime || 0;
      safePlay(large);
    } else {
      large.addEventListener('loadedmetadata', () => { if (dialog.open) safePlay(large); }, { once: true });
    }
  }
  function hideHover() {
    if (!hovering) return;
    hovering = false;
    hoverTarget = null;
    hover.classList.remove('is-visible');
    refreshPlayback();
  }
  function showHover(bounds, target = null) {
    if (dialog.open || matchMedia('(hover:none)').matches) return;
    const width = Math.min(720, innerWidth - 40);
    const height = width * 9 / 16;
    hover.style.left = `${Math.max(20, Math.min(innerWidth - width - 20, (bounds.left + bounds.right - width) / 2))}px`;
    hover.style.top = `${bounds.top > height + 32 ? bounds.top - height - 12 : Math.max(20, Math.min(innerHeight - height - 20, bounds.bottom + 12))}px`;
    if (hovering) return;
    load();
    hovering = true;
    hoverTarget = target;
    hover.classList.add('is-visible');
    startHoverPlayback();
  }
  window.updateGalleryVideoHover = bounds => {
    if (fallbackCard) return;
    if (!bounds) {
      waitForPointerExit = false;
      hideHover();
    } else if (!waitForPointerExit) {
      showHover(bounds);
    }
  };
  function attach() {
    stage = document.querySelector('#interaction-gallery .showcase__stage');
    if (!stage) return;
    const fallback = stage.querySelector('.showcase__fallback');
    if (fallback) {
      const target = [...fallback.querySelectorAll('button')].find(b => b.textContent.trim() === '移动端预约');
      if (target && target !== fallbackCard) {
        fallbackCard = target;
        target.classList.add('gallery-video-fallback');
        target.append(makePreview('gallery-video-small'));
        target.addEventListener('mouseenter', () => showHover(target.getBoundingClientRect(), target));
        target.addEventListener('mouseleave', hideHover);
        target.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); openDialog(); }, true);
      }
    } else {
      fallbackCard = null;
    }
    refreshPlayback();
  }
  const observer = new MutationObserver(() => {
    if (syncing) return;
    syncing = true;
    requestAnimationFrame(() => { syncing = false; attach(); });
  });
  observer.observe(document.getElementById('root'), {subtree:true,childList:true,characterData:true});
  const intersection = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; refreshPlayback(); }, {threshold:.15});
  function findStage() {
    attach();
    if (!stage) {
      requestAnimationFrame(findStage);
      return;
    }
    intersection.observe(stage);
    const warmup = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      warmup.disconnect();
      load();
    }, { rootMargin: '420px 0px' });
    warmup.observe(stage);
  }
  findStage();
  document.addEventListener('visibilitychange', refreshPlayback);
  reduced.addEventListener('change', refreshPlayback);
  window.addEventListener('resize', () => { if (hovering && hoverTarget) showHover(hoverTarget.getBoundingClientRect(), hoverTarget); });
  window.openGalleryVideo = openDialog;
})();

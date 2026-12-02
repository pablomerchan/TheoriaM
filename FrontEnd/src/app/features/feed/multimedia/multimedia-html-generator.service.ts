import { Injectable } from '@angular/core';

import { ArticuloFeed } from '../feed.models';

interface StorySection {
  heading: string;
  paragraphs: string[];
  image?: { src: string; alt: string };
}

interface StoryQuote {
  text: string;
  image?: { src: string; alt: string };
}

interface StoryScene {
  type: 'cover' | 'introduction' | 'content' | 'quote' | 'ending';
  eyebrow: string;
  title: string;
  text: string;
  image?: { src: string; alt: string };
  duration: number;
}

@Injectable({ providedIn: 'root' })
export class MultimediaHtmlGeneratorService {
  generar(titulo: string, contenido: string, musicaUrl = ''): string {
    const tituloSeguro = titulo.trim();
    const parsed = this.parseContent(contenido);
    const scenes = this.createScenes(tituloSeguro, parsed.introduction, parsed.sections, parsed.quotes);
    const readingHtml = this.sanitizeContent(contenido);
    const documentTitle = this.escapeHtml(tituloSeguro);
    const audioUrl = musicaUrl.trim() ? this.safeImageUrl(musicaUrl.trim()) : null;

    return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#11100f">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src https: http: data:; media-src https: http:; font-src https: data:; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'">
  <title>${documentTitle} — Experiencia</title>
  <style>
    :root{color-scheme:dark;--gold:#e9bd67;--ink:#11100f;--cream:#f5f0e7;--white:#fbf8f2;--muted:#c9c1b6}
    *{box-sizing:border-box}
    html,body{width:100%;height:100%;margin:0}
    body{overflow:hidden;background:var(--ink);color:var(--white);font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
    button,select,input{font:inherit}
    button{color:inherit;cursor:pointer}
    button:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid #9dbdff;outline-offset:3px}
    .experience{position:relative;width:100%;height:100%;min-height:100svh;overflow:hidden;background:#171513}
    .topbar{position:absolute;z-index:10;inset:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:16px clamp(16px,5vw,76px);background:linear-gradient(#0009,transparent)}
    .brand{max-width:38vw;overflow:hidden;color:#fff;text-decoration:none;text-overflow:ellipsis;white-space:nowrap;font-size:.82rem;font-weight:750;letter-spacing:.08em;text-transform:uppercase}
    .mode-switch{display:flex;align-items:center;gap:8px}
    .mode-switch button{min-height:44px;padding:9px 14px;border:1px solid #ffffff3b;border-radius:999px;background:#ffffff1a;backdrop-filter:blur(12px)}
    .mode-switch button.active{border-color:var(--gold);background:var(--gold);color:#171513}
    .stage{position:absolute;inset:0;overflow:hidden;background:#191715}
    .scene{position:absolute;inset:0;display:flex;align-items:center;opacity:0;visibility:hidden;transform:translateX(26px) scale(1.015);transition:opacity .75s ease,transform .9s cubic-bezier(.2,.7,.2,1),visibility .75s}
    .scene.active{z-index:1;opacity:1;visibility:visible;transform:translateX(0) scale(1)}
    .scene-image,.scene-fallback,.scene-shade{position:absolute;inset:0;width:100%;height:100%}
    .scene-image{object-fit:cover;animation:kenburns 16s ease-out both}
    .scene-fallback{background:radial-gradient(ellipse at 70% 40%,#5f4b35,#211c17 58%,#11100f)}
    .scene-shade{background:linear-gradient(90deg,#090807e8 0%,#090807a8 50%,#09080730 100%)}
    .scene[data-layout="quote"] .scene-shade{background:#090807a8}
    .scene[data-layout="minimal"] .scene-shade{background:linear-gradient(110deg,#090807b8,#09080772)}
    .scene[data-layout="split"] .scene-image{inset:10% 5% 10% auto;width:48%;height:80%;border-radius:8px;box-shadow:0 28px 90px #0009}
    .scene[data-layout="split"] .scene-shade{background:linear-gradient(90deg,#090807ed 0%,#090807d8 42%,#09080738 75%,#09080720)}
    .scene-copy{position:relative;z-index:2;width:min(760px,68vw);padding:clamp(28px,8vw,120px);animation:copyIn .8s both}
    .scene[data-layout="minimal"] .scene-copy{width:min(920px,84vw);margin:auto;text-align:center}
    .scene[data-layout="minimal"] .scene-text{margin-inline:auto}
    .scene[data-layout="minimal"] .scene-tags{justify-content:center}
    .scene[data-layout="quote"] .scene-copy{width:min(1080px,90vw);margin:auto;text-align:center}
    .scene[data-layout="quote"] .scene-text{margin-inline:auto}
    .eyebrow{margin:0 0 18px;color:var(--gold);font-size:.72rem;font-weight:800;letter-spacing:.2em;text-transform:uppercase}
    h1,h2,.quote{margin:0;font-family:Georgia,"Times New Roman",serif;font-weight:400;text-wrap:balance}
    h1{max-width:950px;font-size:clamp(3.2rem,8vw,8rem);line-height:.96}
    h2{max-width:850px;font-size:clamp(2.6rem,6.2vw,6rem);line-height:1}
    .quote{max-width:1000px;font-size:clamp(2.2rem,5.6vw,5.6rem);font-style:italic;line-height:1.12}
    .scene-text{max-width:650px;margin:24px 0 0;color:#f0ece5;font-size:clamp(1rem,1.6vw,1.3rem);line-height:1.75}
    .scene-tags{display:flex;flex-wrap:wrap;gap:9px;margin-top:24px}
    .scene-tags span{padding:8px 13px;border:1px solid #ffffff67;border-radius:99px;color:#f7f2e9;font-size:.85rem}
    .start{margin-top:30px;padding:14px 20px;border:0;border-radius:99px;background:var(--gold);color:#171513;font-weight:800}
    .controls{position:absolute;z-index:10;inset:auto 0 0;display:flex;align-items:center;gap:10px;padding:18px clamp(12px,5vw,76px) 22px;background:linear-gradient(transparent,#000d)}
    .control{display:grid;width:44px;height:44px;flex:0 0 44px;place-items:center;border:1px solid #ffffff4d;border-radius:50%;background:#ffffff20;font-weight:700}
    .control svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
    .slide-navigation-button{border:0;border-radius:0;background:transparent;color:#fff}
    .slide-navigation-button svg{filter:drop-shadow(0 1px 1px #000) drop-shadow(0 0 3px #000);stroke-width:2.5}
    .control[aria-pressed="true"]{border-color:var(--gold);background:var(--gold);color:#171513}
    .progress{height:4px;flex:1;overflow:hidden;border-radius:10px;background:#ffffff55}
    .progress-fill{width:0;height:100%;background:var(--gold);transition:width .12s linear}
    .counter{min-width:60px;color:#f3eee6;font-size:.82rem;font-variant-numeric:tabular-nums;text-align:center}
    .volume-label input{width:72px;accent-color:var(--gold)}
    .reading{position:absolute;inset:0;z-index:20;display:none;overflow:auto;background:var(--cream);color:#201e1a}
    .reading.open{display:block}
    .reading-toolbar{position:sticky;z-index:2;top:0;display:flex;justify-content:flex-end;padding:14px clamp(20px,7vw,100px);background:#f5f0e7ed;backdrop-filter:blur(8px)}
    .reading-toolbar button{min-height:44px;padding:9px 16px;border:0;border-radius:99px;background:#201e1a;color:white}
    .reading article{max-width:880px;margin:0 auto;padding:24px clamp(22px,7vw,100px) 80px;font-size:1.15rem;line-height:1.9}
    .reading h1{margin:10px 0 28px;font-size:clamp(2.7rem,7vw,5.4rem);line-height:1.03}
    .reading h2,.reading h3{margin:2em 0 .6em;font-size:2rem}
    .reading p{margin:1em 0}
    .reading img{display:block;width:100%;max-height:620px;margin:32px auto;object-fit:cover;border-radius:8px}
    .reading blockquote{margin:2em 0;padding-left:1.2em;border-left:3px solid #b68b3d;font:italic 1.65rem/1.5 Georgia,serif}
    .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
    @keyframes kenburns{from{transform:scale(1)}to{transform:scale(1.075)}}
    @keyframes copyIn{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}
    @media(max-width:720px){
      .topbar{align-items:flex-start;padding:12px}
      .brand{display:none}
      .mode-switch{margin-left:auto;margin-right:0}
      .mode-switch button{min-height:40px;padding:7px 12px}
      .scene{align-items:stretch}
      .scene-image{object-position:center}
      .scene-shade{background:linear-gradient(0deg,#090807ed 0%,#09080785 58%,#09080725 100%)}
      .scene[data-layout="split"] .scene-image{inset:0;width:100%;height:100%;border-radius:0;opacity:.38;box-shadow:none}
      .scene[data-layout="split"] .scene-shade{background:linear-gradient(0deg,#090807ed 0%,#09080785 58%,#09080725 100%)}
      .scene-copy{display:flex;width:100%;height:100%;max-height:100%;flex-direction:column;justify-content:flex-end;overflow-y:auto;padding:56px 7vw 152px}
      h1{font-size:clamp(3rem,14vw,5.4rem)}
      h2{font-size:clamp(2.5rem,11vw,4rem)}
      .quote{font-size:clamp(2.25rem,10vw,3.8rem)}
      .scene-text{margin-top:16px;font-size:1rem;line-height:1.6}
      .controls{gap:4px;padding:12px 8px 14px}
      .control{width:36px;height:36px;flex-basis:36px}
      .progress{min-width:24px}
      .counter{min-width:38px;font-size:.75rem}
      .reading article{font-size:1.05rem}
    }
    @media(prefers-reduced-motion:reduce){
      *,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
    }
  </style>
</head>
<body>
  <main class="experience" id="experience">
    <header class="topbar">
      <a class="brand" href="#" aria-label="Volver a la experiencia">${documentTitle}</a>
      <nav class="mode-switch" aria-label="Modo de artículo">
        <button id="experienceMode" class="active" type="button" aria-pressed="true">Experiencia</button>
        <button id="readingMode" type="button" aria-pressed="false">Leer artículo</button>
      </nav>
    </header>
    <section class="stage" id="stage" aria-label="Historia cinematográfica" aria-live="polite">
      ${scenes.map((scene, index) => this.renderScene(scene, index)).join('\n')}
    </section>
    <section class="reading" id="reading" aria-label="Artículo completo">
      <div class="reading-toolbar"><button id="backToStory" type="button">Volver a la historia</button></div>
      <article><p class="eyebrow">Artículo completo</p><h1>${documentTitle}</h1>${readingHtml}</article>
    </section>
    <footer class="controls" aria-label="Controles de reproducción">
      <button class="control slide-navigation-button" id="previous" type="button" aria-label="Diapositiva anterior" title="Anterior">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14"></path><path d="m19 5-7 7 7 7V5z"></path></svg>
      </button>
      <button class="control slide-navigation-button" id="next" type="button" aria-label="Siguiente diapositiva" title="Siguiente">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 5v14"></path><path d="m5 5 7 7-7 7V5z"></path></svg>
      </button>
      <button class="control slide-navigation-button" id="home" type="button" aria-label="Ir a la primera diapositiva" title="Inicio">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7"></path><path d="M5 9v12h14V9"></path><path d="M9 21v-7h6v7"></path></svg>
      </button>
      <div class="progress" role="progressbar" aria-label="Progreso de la historia" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="progress-fill" id="progressFill"></div></div>
      <span class="counter" id="counter" aria-live="polite"></span>
      ${audioUrl ? '<button class="control" id="musicToggle" type="button" aria-label="Activar música ambiental" aria-pressed="false" title="Música ambiental">♫</button><label class="volume-label"><span class="sr-only">Volumen de música</span><input id="musicVolume" type="range" min="0" max="1" step="0.05" value="0.25" aria-label="Volumen de música"></label><audio id="ambientMusic" src="' + this.escapeAttribute(audioUrl) + '" loop preload="none"></audio>' : ''}
    </footer>
  </main>
  <script>
  (() => {
    const scenes = Array.from(document.querySelectorAll('.scene'));
    document.querySelectorAll('.scene-image').forEach(image => {
      image.addEventListener('error', () => {
        const fallback = document.createElement('div');
        fallback.className = 'scene-fallback';
        fallback.setAttribute('aria-hidden', 'true');
        image.closest('.scene').prepend(fallback);
        image.remove();
      }, { once: true });
    });
    const progressFill = document.getElementById('progressFill');
    const progress = document.querySelector('.progress');
    const counter = document.getElementById('counter');
    const reading = document.getElementById('reading');
    const stage = document.getElementById('stage');
    let current = 0, state = 'idle', timer = 0, startedAt = 0, elapsed = 0;
    const music = document.getElementById('ambientMusic');
    let musicFadeTimer = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function render(index) {
      current = Math.max(0, Math.min(index, scenes.length - 1));
      scenes.forEach((scene, i) => {
        scene.classList.toggle('active', i === current);
        scene.setAttribute('aria-hidden', i === current ? 'false' : 'true');
      });
      elapsed = 0;
      progressFill.style.width = '0%';
      counter.textContent = String(current + 1).padStart(2, '0') + ' / ' + String(scenes.length).padStart(2, '0');
      progress.setAttribute('aria-valuenow', String(Math.round((current / scenes.length) * 100)));
      if (state === 'playing') startTimer();
    }

    function fadeMusic(target, pauseAfter = false) {
      if (!music) return;
      clearInterval(musicFadeTimer);
      const start = music.volume;
      const steps = 12;
      let step = 0;
      musicFadeTimer = window.setInterval(() => {
        step += 1;
        music.volume = Math.max(0, Math.min(1, start + (target - start) * step / steps));
        if (step >= steps) {
          clearInterval(musicFadeTimer);
          if (pauseAfter) music.pause();
        }
      }, 35);
    }

    async function startMusic() {
      if (!music) return;
      music.volume = 0;
      try {
        await music.play();
        fadeMusic(Number(document.getElementById('musicVolume').value));
        document.getElementById('musicToggle').setAttribute('aria-pressed', 'true');
      } catch (error) {
        console.error('No fue posible reproducir la música ambiental.', error);
      }
    }

    function stopMusic() {
      if (music) {
        fadeMusic(0, true);
        document.getElementById('musicToggle').setAttribute('aria-pressed', 'false');
      }
    }

    function startTimer() {
      clearInterval(timer);
      const duration = Number(scenes[current].dataset.duration) || 9000;
      startedAt = performance.now() - elapsed;
      timer = window.setInterval(() => {
        if (state !== 'playing') return;
        elapsed = performance.now() - startedAt;
        const percent = Math.min(100, elapsed / duration * 100);
        progressFill.style.width = percent + '%';
        progress.setAttribute('aria-valuenow', String(Math.round((current + percent / 100) / scenes.length * 100)));
        if (elapsed >= duration) next();
      }, 100);
    }

    function play() {
      if (state === 'finished') render(0);
      state = 'playing';
      startTimer();
      if (music) {
        if (music.paused) startMusic();
        else fadeMusic(Number(document.getElementById('musicVolume').value));
      }
    }

    function pause() {
      if (state !== 'playing') return;
      elapsed = performance.now() - startedAt;
      state = 'paused';
      clearInterval(timer);
      stopMusic();
    }

    function next() {
      if (current >= scenes.length - 1) {
        clearInterval(timer);
        state = 'finished';
        elapsed = 0;
        progressFill.style.width = '100%';
        progress.setAttribute('aria-valuenow', '100');
        stopMusic();
        return;
      }
      render(current + 1);
    }

    function previous() {
      render(Math.max(0, current - 1));
    }

    function goHome() {
      clearInterval(timer);
      state = 'idle';
      elapsed = 0;
      stopMusic();
      render(0);
    }

    function toggleReading(enabled) {
      reading.classList.toggle('open', enabled);
      stage.hidden = enabled;
      document.querySelector('.controls').hidden = enabled;
      document.getElementById('experienceMode').classList.toggle('active', !enabled);
      document.getElementById('readingMode').classList.toggle('active', enabled);
      document.getElementById('experienceMode').setAttribute('aria-pressed', String(!enabled));
      document.getElementById('readingMode').setAttribute('aria-pressed', String(enabled));
      if (enabled) pause();
    }

    document.querySelector('.scene .start').addEventListener('click', () => {
      play();
    });
    document.getElementById('previous').addEventListener('click', previous);
    document.getElementById('next').addEventListener('click', next);
    document.getElementById('home').addEventListener('click', goHome);
    document.getElementById('experienceMode').addEventListener('click', () => toggleReading(false));
    document.getElementById('readingMode').addEventListener('click', () => toggleReading(true));
    document.getElementById('backToStory').addEventListener('click', () => toggleReading(false));
    if (music) {
      const musicButton = document.getElementById('musicToggle');
      const volume = document.getElementById('musicVolume');
      music.volume = Number(volume.value);
      musicButton.addEventListener('click', async () => {
        if (music.paused) {
          await startMusic();
          musicButton.setAttribute('aria-pressed', 'true');
        } else {
          stopMusic();
          musicButton.setAttribute('aria-pressed', 'false');
        }
      });
      volume.addEventListener('input', () => {
        if (!music.paused) fadeMusic(Number(volume.value));
      });
    }
    document.addEventListener('keydown', event => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      if (event.code === 'Space') { event.preventDefault(); state === 'playing' ? pause() : play(); }
      else if (event.code === 'ArrowRight') { event.preventDefault(); next(); }
      else if (event.code === 'ArrowLeft') { event.preventDefault(); previous(); }
      else if (event.code === 'Escape' && reading.classList.contains('open')) toggleReading(false);
    });
    window.addEventListener('beforeunload', () => { clearInterval(timer); clearInterval(musicFadeTimer); });
    window.addEventListener('pagehide', () => { clearInterval(timer); clearInterval(musicFadeTimer); });
    if (reducedMotion) document.documentElement.classList.add('reduced-motion');
    render(0);
  })();
  </script>
</body>
</html>`;
  }

  private createScenes(
    title: string,
    introduction: string,
    sections: StorySection[],
    quotes: StoryQuote[]
  ): StoryScene[] {
    const coverImage = sections.find((section) => section.image)?.image;
    const scenes: StoryScene[] = [{
      type: 'cover',
      eyebrow: 'Una historia en imágenes',
      title,
      text: introduction || 'Una experiencia editorial construida a partir de este artículo.',
      image: coverImage,
      duration: 9000
    }];

    if (introduction) {
      scenes.push({
        type: 'introduction',
        eyebrow: 'El comienzo',
        title: 'Una idea toma forma',
        text: introduction,
        image: coverImage,
        duration: 10000
      });
    }

    sections.slice(0, 5).forEach((section, index) => {
      const fullText = section.paragraphs.join(' ').trim();
      scenes.push({
        type: 'content',
        eyebrow: `Capítulo ${String(index + 1).padStart(2, '0')}`,
        title: section.heading,
        text: fullText,
        image: section.image ?? sections[(index + 1) % sections.length]?.image ?? coverImage,
        duration: Math.min(15000, Math.max(8500, fullText.length * 48))
      });
    });

    quotes.slice(0, 2).forEach((quote, index) => {
      scenes.push({
        type: 'quote',
        eyebrow: index === 0 ? 'Una pausa para pensar' : 'La idea permanece',
        title: quote.text,
        text: '',
        image: quote.image ?? coverImage,
        duration: 9000
      });
    });

    const lastSection = sections[sections.length - 1];
    scenes.push({
      type: 'ending',
      eyebrow: 'El final es también un comienzo',
      title: 'Llévate esta idea contigo.',
      text: lastSection?.paragraphs.join(' ') || introduction || title,
      image: lastSection?.image ?? coverImage,
      duration: 9000
    });

    return scenes;
  }

  private parseContent(content: string): {
    introduction: string;
    sections: StorySection[];
    quotes: StoryQuote[];
  } {
    const document = new DOMParser().parseFromString(content, 'text/html');
    const sections: StorySection[] = [];
    const quotes: StoryQuote[] = [];
    const introParagraphs: string[] = [];
    let currentSection: StorySection | null = null;
    let firstImage: { src: string; alt: string } | undefined;

    for (const node of Array.from(document.body.querySelectorAll('h1,h2,h3,p,blockquote,figure,img,ul,ol'))) {
      const tag = node.tagName.toLowerCase();
      const text = this.cleanText(node.textContent ?? '');
      if (tag === 'h1') {
        continue;
      }
      if (tag === 'h2' || tag === 'h3') {
        currentSection = { heading: text || 'Idea principal', paragraphs: [] };
        sections.push(currentSection);
      } else if (tag === 'p') {
        if (currentSection) currentSection.paragraphs.push(text);
        else if (text) introParagraphs.push(text);
      } else if (tag === 'blockquote') {
        if (text) quotes.push({ text });
      } else if (tag === 'img' || tag === 'figure') {
        if (tag === 'img' && node.parentElement?.closest('figure')) {
          continue;
        }
        const image = tag === 'img' ? node as HTMLImageElement : node.querySelector('img');
        const parsed = image ? this.parseImage(image) : undefined;
        if (parsed) {
          firstImage = firstImage ?? parsed;
          if (currentSection) currentSection.image = currentSection.image ?? parsed;
        }
      } else if (tag === 'ul' || tag === 'ol') {
        const listText = Array.from(node.querySelectorAll('li'))
          .map((item) => this.cleanText(item.textContent ?? ''))
          .filter(Boolean)
          .join(' · ');
        if (listText) {
          if (currentSection) currentSection.paragraphs.push(listText);
          else introParagraphs.push(listText);
        }
      }
    }

    if (sections.length === 0) {
      const paragraphs = Array.from(document.querySelectorAll('p'))
        .map((paragraph) => this.cleanText(paragraph.textContent ?? ''))
        .filter(Boolean);
      paragraphs.slice(1).forEach((paragraph, index) =>
        sections.push({ heading: `Idea ${index + 1}`, paragraphs: [paragraph] })
      );
    }
    if (firstImage && sections.length > 0 && !sections.some((section) => section.image)) {
      sections[0].image = firstImage;
    }

    return {
      introduction: introParagraphs.join(' '),
      sections: sections.filter((section) => section.paragraphs.length > 0 || section.image),
      quotes
    };
  }

  private renderScene(scene: StoryScene, index: number): string {
    const title = this.escapeHtml(scene.title);
    const eyebrow = this.escapeHtml(scene.eyebrow);
    const text = this.escapeHtml(scene.text);
    const image = scene.image
      ? `<img class="scene-image" src="${this.escapeAttribute(scene.image.src)}" alt="${this.escapeAttribute(scene.image.alt)}" loading="${index < 2 ? 'eager' : 'lazy'}">`
      : '<div class="scene-fallback" aria-hidden="true"></div>';
    const titleMarkup = scene.type === 'quote'
      ? `<blockquote class="quote">${title}</blockquote>`
      : scene.type === 'cover'
        ? `<h1>${title}</h1>`
        : `<h2>${title}</h2>`;
    const textMarkup = text ? `<p class="scene-text">${text}</p>` : '';
    const startButton = scene.type === 'cover'
      ? '<button class="start" type="button">Comenzar historia</button>'
      : '';
    const tags = scene.type === 'cover'
      ? '<div class="scene-tags"><span>Identidad</span><span>Perspectiva</span><span>Inspiración</span></div>'
      : '';

    return `<article class="scene" data-layout="${scene.type === 'quote' ? 'quote' : index % 3 === 0 ? 'cinematic' : index % 3 === 1 ? 'split' : 'minimal'}" data-duration="${scene.duration}" aria-hidden="${index === 0 ? 'false' : 'true'}">
      ${image}<div class="scene-shade" aria-hidden="true"></div>
      <div class="scene-copy"><p class="eyebrow">${eyebrow}</p>${titleMarkup}${textMarkup}${tags}${startButton}</div>
    </article>`;
  }

  private sanitizeContent(content: string): string {
    const document = new DOMParser().parseFromString(content, 'text/html');
    document.querySelectorAll('script,style,iframe,object,embed,form,link,meta,base,svg,math').forEach((node) => node.remove());
    document.querySelectorAll('*').forEach((element) => {
      Array.from(element.attributes).forEach((attribute) => {
        if (
          attribute.name.toLowerCase().startsWith('on') ||
          ['style', 'srcdoc', 'formaction'].includes(attribute.name.toLowerCase())
        ) {
          element.removeAttribute(attribute.name);
        }
      });
      if (['IMG', 'SOURCE'].includes(element.tagName)) {
        const src = element.getAttribute('src');
        if (src) {
          const safeUrl = this.safeImageUrl(src);
          if (safeUrl) element.setAttribute('src', safeUrl);
          else element.removeAttribute('src');
        }
        element.removeAttribute('srcset');
      }
      if (element.tagName === 'A') {
        const href = element.getAttribute('href');
        if (href && !this.safeLinkUrl(href)) {
          element.removeAttribute('href');
        }
        element.setAttribute('rel', 'noopener noreferrer');
        element.setAttribute('target', '_blank');
      }
    });
    return document.body.innerHTML;
  }

  private parseImage(image: HTMLImageElement): { src: string; alt: string } | undefined {
    const src = image.getAttribute('src');
    const safeSrc = src ? this.safeImageUrl(src) : null;
    return safeSrc
      ? { src: safeSrc, alt: this.cleanText(image.getAttribute('alt') ?? '') }
      : undefined;
  }

  private safeImageUrl(value: string): string | null {
    try {
      const url = new URL(value, document.baseURI);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  }

  private safeLinkUrl(value: string): string | null {
    try {
      const url = new URL(value, document.baseURI);
      return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  }

  private cleanText(value: string): string {
    return value.replace(/\s+/g, ' ').trim();
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private escapeAttribute(value: string): string {
    return this.escapeHtml(value).replace(/`/g, '&#96;');
  }
}

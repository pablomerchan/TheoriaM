import { TestBed } from '@angular/core/testing';

import { MultimediaHtmlGeneratorService } from './multimedia-html-generator.service';

describe('MultimediaHtmlGeneratorService', () => {
  let generator: MultimediaHtmlGeneratorService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    generator = TestBed.inject(MultimediaHtmlGeneratorService);
  });

  it('genera una página autónoma con narrativa, lectura completa y controles', () => {
    const html = generator.generar(
      'Crea tu guardarropa consciente',
      `<p>Elegir mejor transforma la relación con lo que vestimos.</p>
       <img src="https://images.example.test/cover.jpg" alt="Un guardarropa">
       <h2>Prendas funcionales</h2><p>Una base práctica para el día a día.</p>
       <h2>Autenticidad</h2><p>Elige lo que encaja contigo.</p>
       <blockquote>Usa lo que cuenta tu historia.</blockquote>
       <h2>Durabilidad</h2><p>Cuida las prendas que eliges.</p>`
    );

    expect(html).toContain('<!doctype html>');
    expect(html).toContain('Crea tu guardarropa consciente');
    expect(html).toContain('Prendas funcionales');
    expect(html).toContain('Usa lo que cuenta tu historia.');
    expect(html).not.toContain('id="playPause"');
    expect(html).toContain("document.querySelector('.scene .start').addEventListener('click', () => {");
    expect(html).toContain('.mode-switch{margin-left:auto;margin-right:0}');
    expect(html).toContain('id="reading"');
    expect(html).toContain('aria-label="Diapositiva anterior"');
    expect(html).toContain('aria-label="Siguiente diapositiva"');
    expect(html).toContain('id="home" type="button" aria-label="Ir a la primera diapositiva"');
    expect(html).toContain("document.getElementById('home').addEventListener('click', goHome);");
    expect(html).toContain('function goHome()');
    expect(html).toContain('.slide-navigation-button{border:0;border-radius:0;background:transparent;color:#fff}');
    expect(html).toContain('drop-shadow(0 1px 1px #000) drop-shadow(0 0 3px #000)');
    expect(html).not.toContain('id="fullscreen"');
    expect(html).not.toContain('id="narration"');
    expect(html).not.toContain('id="captionsToggle"');
    expect(html).not.toContain('requestFullscreen');
    expect(html).not.toContain('speechSynthesis');
    expect(html).toContain('prefers-reduced-motion');
    expect((html.match(/class="scene"/g) ?? []).length).toBeGreaterThanOrEqual(7);
    const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    expect(script).toBeTruthy();
    expect(() => new Function(script!)).not.toThrow();
  });

  it('incluye música ambiental opcional con control de volumen y fundido', () => {
    const html = generator.generar(
      'Artículo musical',
      '<p>Introducción.</p><h2>Sección</h2><p>Texto.</p>',
      'https://media.example.test/ambiente.mp3'
    );

    expect(html).toContain('id="ambientMusic"');
    expect(html).toContain('id="musicVolume"');
    expect(html).toContain('function fadeMusic');
  });

  it('neutraliza scripts y URLs de imagen no seguras en el modo lectura y escenas', () => {
    const html = generator.generar(
      'Artículo de prueba',
      `<p>Texto seguro</p><h2>Capítulo</h2><p>Contenido</p>
       <img src="javascript:alert(1)" alt="Imagen">
       <script>window.comprometido = true</script>
       <p onclick="alert(1)">Texto interactivo no permitido</p>`
    );

    expect(html).not.toContain('window.comprometido');
    expect(html).not.toContain('javascript:alert');
    expect(html).not.toContain('onclick="alert(1)"');
    expect(html).toContain('Texto interactivo no permitido');
  });
});

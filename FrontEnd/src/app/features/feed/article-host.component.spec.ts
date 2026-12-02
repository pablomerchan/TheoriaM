import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ArticleHostComponent } from './article-host.component';
import { FeedApiService } from './feed-api.service';
import { FeedContractService } from './feed-contract.service';
import { ArticuloFeed } from './feed.models';

describe('ArticleHostComponent reading controls', () => {
  let fixture: ComponentFixture<ArticleHostComponent>;
  let component: ArticleHostComponent;

  const articulo: ArticuloFeed = {
    id: 1,
    titulo: 'Artículo de prueba',
    publicado_en: '2026-01-01T00:00:00Z',
    me_gusta: false,
    total_me_gusta: 0,
    comentarios: [],
    bloques: [],
    tiene_experiencia: false
  };

  let obtenerExperiencia: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    localStorage.clear();
    obtenerExperiencia = vi.fn(() => of('<!doctype html><title>Historia</title>'));
    await TestBed.configureTestingModule({
      imports: [ArticleHostComponent],
      providers: [
        { provide: FeedContractService, useValue: { texto: (clave: string) => clave } },
        {
          provide: FeedApiService,
          useValue: {
            alternarMeGusta: () => of({ me_gusta: false, total_me_gusta: 0 }),
            crearComentario: () => of({}),
            obtenerExperiencia
          }
        }
      ]
    }).compileComponents();
  });

  function createComponent(): void {
    fixture = TestBed.createComponent(ArticleHostComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('articulo', articulo);
    fixture.componentRef.setInput('posicion', 1);
    fixture.componentRef.setInput('totalArticulos', 1);
    fixture.detectChanges();
  }

  it('usa 20 px por defecto y persiste el tamaño dentro de 16-28 px', () => {
    createComponent();

    expect(component.tamanoFuente()).toBe(20);
    for (let i = 0; i < 6; i++) {
      component.aumentarTamanoFuente();
    }
    component.aumentarTamanoFuente();
    expect(component.tamanoFuente()).toBe(28);
    expect(localStorage.getItem('theoriam.feed.article-font-size')).toBe('28');

    for (let i = 0; i < 8; i++) {
      component.disminuirTamanoFuente();
    }
    expect(component.tamanoFuente()).toBe(16);
    expect(localStorage.getItem('theoriam.feed.article-font-size')).toBe('16');
  });

  it('recupera la preferencia guardada y muestra solo los controles de ajuste', () => {
    localStorage.setItem('theoriam.feed.article-font-size', '26');
    createComponent();

    expect(component.tamanoFuente()).toBe(26);
    const fontButtons = fixture.nativeElement.querySelectorAll('.font-controls button');
    expect(fontButtons.length).toBe(2);
    expect(fixture.nativeElement.querySelector('.font-controls').textContent).not.toContain('26px');
  });

  it('cambia y persiste el contraste de lectura en todos los artículos', () => {
    createComponent();

    const anotherFixture = TestBed.createComponent(ArticleHostComponent);
    anotherFixture.componentRef.setInput('articulo', { ...articulo, id: 2 });
    anotherFixture.componentRef.setInput('posicion', 2);
    anotherFixture.componentRef.setInput('totalArticulos', 2);
    anotherFixture.detectChanges();

    component.preferenciasLectura.alternarContraste();
    fixture.detectChanges();
    anotherFixture.detectChanges();

    expect(component.preferenciasLectura.contrasteOscuro()).toBe(true);
    expect(fixture.nativeElement.querySelector('.feed-article').classList.contains('dark-contrast')).toBe(true);
    expect(anotherFixture.nativeElement.querySelector('.feed-article').classList.contains('dark-contrast')).toBe(true);
    expect(localStorage.getItem('theoriam.feed.article-contrast')).toBe('dark');
  });

  it('restaura el contraste elegido al cargar el feed', () => {
    localStorage.setItem('theoriam.feed.article-contrast', 'dark');
    createComponent();

    expect(component.preferenciasLectura.contrasteOscuro()).toBe(true);
    expect(fixture.nativeElement.querySelector('.feed-article').classList.contains('dark-contrast')).toBe(true);
  });

  it('carga automáticamente la experiencia vinculada dentro del artículo', () => {
    createComponent();

    fixture.componentRef.setInput('articulo', { ...articulo, tiene_experiencia: true });
    fixture.detectChanges();

    expect(obtenerExperiencia).toHaveBeenCalledWith(articulo.id, 'inicio');
    const iframe = fixture.nativeElement.querySelector(
      '.feed-article app-multimedia-html-experience iframe'
    ) as HTMLIFrameElement;
    expect(iframe).not.toBeNull();
    expect(iframe.srcdoc).toContain('<title>Historia</title>');
    expect(iframe.getAttribute('sandbox')).toBe('allow-scripts');
    expect(fixture.nativeElement.querySelector('.multimedia-button')).toBeNull();
    expect(fixture.nativeElement.querySelector('.article-content-viewport')).toBeNull();
  });

  it('muestra HTML autónomo directamente y conserva el texto para usarlo como fallback', async () => {
    const documentoHtml =
      '<!doctype html><html lang="es"><head><title>Mi historia</title></head>' +
      '<body><main><button class="start">Comenzar historia</button><section class="scene"></section></main>' +
      '<section class="reading"><article><h2>Lectura completa</h2><p>Texto recuperable</p></article></section>' +
      '<footer class="controls"><button>Narración</button><button>Subtítulos</button>' +
      '<button id="previous">←</button><button id="next">→</button>' +
      '<button id="playPause" aria-label="Reproducir historia">▶</button>' +
      '<button id="playButton" aria-label="Reproducir historia">▶</button></footer></body></html>';
    const articuloConHtml = {
      ...articulo,
      bloques: [
        {
          id: 8,
          orden: 1,
          tipo: 'texto',
          payload: { contenido: documentoHtml }
        }
      ]
    };
    fixture = TestBed.createComponent(ArticleHostComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('articulo', articuloConHtml);
    fixture.componentRef.setInput('posicion', 1);
    fixture.componentRef.setInput('totalArticulos', 1);
    fixture.detectChanges();

    expect(component.puedeAbrirExperiencia()).toBe(true);
    const iframe = fixture.nativeElement.querySelector(
      'app-multimedia-html-experience iframe'
    ) as HTMLIFrameElement;
    expect(iframe).not.toBeNull();
    expect(iframe.getAttribute('src')).toBeNull();
    expect(fixture.nativeElement.querySelector('.multimedia-button')).toBeNull();
    expect(fixture.nativeElement.querySelector('.article-content-viewport')).toBeNull();
    expect(obtenerExperiencia).not.toHaveBeenCalled();
    const documento = iframe.srcdoc;
    expect(documento).toContain('data-feed-embed-layout');
    expect(documento).toContain('data-feed-embed-controls');
    expect(documento).toContain('#fullscreen');
    expect(documento).toContain('#captionsToggle');
    expect(documento).toContain('#playPause, #playButton');
    expect(documento).toContain('id="homeButton"');
    expect(documento).toContain('aria-label="Diapositiva anterior"');
    expect(documento).toContain('aria-label="Siguiente diapositiva"');
    expect(documento).toContain('aria-label="Ir a la primera diapositiva"');
    expect(documento).toContain('border-radius: 0 !important');
    expect(documento).toContain('background: transparent !important');
    expect(documento).toContain('drop-shadow(0 1px 1px #000) drop-shadow(0 0 3px #000)');
    expect(documento).toContain('__feedPreviousButton.click()');
    expect(documento).toContain('.controls .control { width: 36px !important');
    expect(documento).toContain('.toolbar .control { width: auto !important');
    expect(documento).toContain('display: none !important');

    iframe.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(component.experienciaFallida()).toBe(true);
    expect(
      fixture.nativeElement.querySelector('.article-content-viewport')
    ).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.article-content').textContent).toContain(
      'Texto recuperable'
    );
  });

  it('muestra el contenido del artículo si falla la carga de la experiencia vinculada', () => {
    obtenerExperiencia.mockReturnValue(throwError(() => new Error('offline')));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    createComponent();
    fixture.componentRef.setInput('articulo', {
      ...articulo,
      tiene_experiencia: true,
      bloques: [
        {
          id: 9,
          orden: 1,
          tipo: 'texto',
          payload: { contenido: '<p>Texto alternativo</p>' }
        }
      ]
    });
    fixture.detectChanges();

    expect(component.experienciaFallida()).toBe(true);
    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.article-content-viewport')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.article-block')).not.toBeNull();
  });

  it('expande el contenido y usa un control de modo lectura con icono accesible', () => {
    createComponent();
    component.contenidoExpandible.set(true);
    fixture.detectChanges();

    const contentToggle = fixture.nativeElement.querySelector('.content-toggle') as HTMLButtonElement;
    expect(contentToggle.textContent.trim()).toBe('Ver más');
    contentToggle.click();
    fixture.detectChanges();
    expect(contentToggle.textContent.trim()).toBe('Ver menos');
    expect(contentToggle.getAttribute('aria-expanded')).toBe('true');

    const readingModeButton = fixture.nativeElement.querySelector('.reading-mode-button') as HTMLButtonElement;
    expect(readingModeButton.querySelector('svg')).not.toBeNull();
    expect(readingModeButton.getAttribute('aria-label')).toBe('Activar modo lectura');
    readingModeButton.click();
    fixture.detectChanges();
    expect(readingModeButton.getAttribute('aria-label')).toBe('Salir del modo lectura');
  });
});

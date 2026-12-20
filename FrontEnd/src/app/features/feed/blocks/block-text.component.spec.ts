import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { FeedApiService } from '../feed-api.service';
import { MARCADOR_INDICE_FEED } from '../feed.constants';
import { FeedContractService } from '../feed-contract.service';
import { BlockTextComponent } from './block-text.component';

describe('BlockTextComponent', () => {
  let fixture: ComponentFixture<BlockTextComponent>;
  const listarIndice = vi.fn(() => of([{ id: 12, titulo: 'Guía de colores' }]));

  beforeEach(async () => {
    listarIndice.mockClear();
    await TestBed.configureTestingModule({
      imports: [BlockTextComponent],
      providers: [
        { provide: FeedApiService, useValue: { listarIndice } },
        { provide: FeedContractService, useValue: { texto: (clave: string) => clave } }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(BlockTextComponent);
  });

  it('deja que Angular sanitice el HTML antes de mostrarlo', () => {
    fixture.componentRef.setInput(
      'payload',
      {
        contenido: '<p>Texto seguro</p><img src="x" onerror="alert(1)"><script>alert(1)</script>'
      }
    );
    fixture.detectChanges();

    const contenido = fixture.nativeElement.querySelector('.text-block') as HTMLElement;
    expect(contenido.textContent).toContain('Texto seguro');
    expect(contenido.querySelector('script')).toBeNull();
    expect(contenido.querySelector('img')?.hasAttribute('onerror')).toBe(false);
  });

  it('conserva el video HTML y sus controles al mostrar el bloque', () => {
    fixture.componentRef.setInput('payload', {
      contenido:
        '<video controls playsinline preload="metadata"><source src="/videos/TipMujerRelojArena_web.mp4" type="video/mp4"></video><p>Texto después del video</p>'
    });
    fixture.detectChanges();

    const video = fixture.nativeElement.querySelector('.text-block video') as HTMLVideoElement;
    expect(video).not.toBeNull();
    expect(video.controls).toBe(true);
    expect(video.autoplay).toBe(false);
    expect(video.querySelector('source')?.getAttribute('src')).toBe(
      '/videos/TipMujerRelojArena_web.mp4'
    );

    const cinemaToggle = fixture.nativeElement.querySelector(
      '.cinema-mode-toggle'
    ) as HTMLButtonElement;
    expect(cinemaToggle).not.toBeNull();
    expect(video.nextElementSibling?.classList).toContain('cinema-mode-controls');
    expect(cinemaToggle.getAttribute('aria-pressed')).toBe('false');
    expect(cinemaToggle.textContent).toContain('feed.video.cinemaMode');

    cinemaToggle.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.text-block').classList).toContain('cinema-mode');
    expect(cinemaToggle.getAttribute('aria-pressed')).toBe('true');
    expect(cinemaToggle.textContent).toContain('feed.video.cinemaMode.exit');

    cinemaToggle.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.text-block').classList).not.toContain(
      'cinema-mode'
    );
    expect(cinemaToggle.getAttribute('aria-pressed')).toBe('false');
  });

  it('no muestra la opción de modo cine cuando el bloque no contiene video', () => {
    fixture.componentRef.setInput('payload', { contenido: '<p>Solo texto</p>' });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.cinema-mode-toggle')).toBeNull();
  });

  it('reemplaza el marcador del editor con el índice del menú actual', () => {
    fixture.componentRef.setInput('payload', {
      contenido: `<p>Introducción</p>${MARCADOR_INDICE_FEED}<p>Conclusión</p>`
    });
    fixture.componentRef.setInput('menuId', 'consejos');
    fixture.detectChanges();

    expect(listarIndice).toHaveBeenCalledWith('consejos');
    expect(fixture.nativeElement.textContent).toContain('Guía de colores');
    expect(fixture.nativeElement.textContent).not.toContain(MARCADOR_INDICE_FEED);
  });
});

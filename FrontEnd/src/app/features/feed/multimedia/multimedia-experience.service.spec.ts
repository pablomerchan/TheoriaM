import { TestBed } from '@angular/core/testing';

import { ArticuloFeed } from '../feed.models';
import { MultimediaExperienceService } from './multimedia-experience.service';

describe('MultimediaExperienceService', () => {
  let service: MultimediaExperienceService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MultimediaExperienceService);
  });

  it('detecta imágenes contenidas dentro de HTML editable y genera escenas', () => {
    const articulo: ArticuloFeed = {
      id: 42,
      titulo: 'Crea tu guardarropa consciente',
      publicado_en: '2026-11-30T22:52:39',
      me_gusta: false,
      total_me_gusta: 0,
      comentarios: [],
      tiene_experiencia: false,
      bloques: [
        {
          id: 1,
          orden: 1,
          tipo: 'texto',
          payload: {
            contenido:
              '<h2>Prendas funcionales</h2><p>Las prendas deben adaptarse a tu rutina.</p><blockquote>Las mejores prendas son las que vuelves a usar.</blockquote><img src="https://example.test/guardarropa.jpg" alt="Guardarropa organizado">'
          }
        },
        {
          id: 2,
          orden: 2,
          tipo: 'texto',
          payload: {
            contenido:
              '<h2>Combinaciones con propósito</h2><p>Equilibrar silueta y proporción ayuda a expresar una intención.</p>'
          }
        }
      ]
    };

    expect(service.puedeAbrirExperiencia(articulo)).toBe(true);

    const escenas = service.crearEscenas(articulo);
    expect(escenas.length).toBeGreaterThanOrEqual(4);
    expect(escenas[0].type).toBe('cover');
    expect(escenas[0].image).toBe('https://example.test/guardarropa.jpg');
    expect(escenas.some((escena) => escena.type === 'ending')).toBe(true);
    expect(escenas.every((escena) => escena.narration.length > 0)).toBe(true);
  });

  it('genera una escena de cierre sin modificar el artículo original', () => {
    const articulo: ArticuloFeed = {
      id: 43,
      titulo: 'Artículo de ejemplo',
      publicado_en: '2026-11-30T22:52:39',
      me_gusta: false,
      total_me_gusta: 0,
      comentarios: [],
      tiene_experiencia: false,
      bloques: [
        {
          id: 1,
          orden: 1,
          tipo: 'texto',
          payload: { contenido: '<p>Contenido original completo.</p>' }
        }
      ]
    };

    const escenas = service.crearEscenas(articulo);

    expect(escenas[escenas.length - 1].type).toBe('ending');
    expect(articulo.bloques[0].payload['contenido']).toBe('<p>Contenido original completo.</p>');
  });
});

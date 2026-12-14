import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, vi } from 'vitest';

import { FeedAdminComponent } from './feed-admin.component';
import { FeedAdminApiService } from './feed-admin-api.service';
import { MARCADOR_INDICE_FEED } from './feed.constants';

describe('FeedAdminComponent', () => {
  let fixture: ComponentFixture<FeedAdminComponent>;
  let api: {
    listar: ReturnType<typeof vi.fn>;
    listarMenus: ReturnType<typeof vi.fn>;
    crear: ReturnType<typeof vi.fn>;
    actualizar: ReturnType<typeof vi.fn>;
    eliminar: ReturnType<typeof vi.fn>;
  };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  beforeEach(async () => {
    api = {
      listar: vi.fn(() => of([])),
      listarMenus: vi.fn(() => of([{
        id: 'inicio',
        etiqueta: 'Inicio',
        icono: '⌂',
        destino: 'feed',
        valor: '',
        criterio_filtro: null
      }])),
      crear: vi.fn(() => of({ id: 1 })),
      actualizar: vi.fn(() => of({ id: 1 })),
      eliminar: vi.fn(() => of(undefined))
    };
    await TestBed.configureTestingModule({
      imports: [FeedAdminComponent],
      providers: [
        provideRouter([]),
        {
          provide: FeedAdminApiService,
          useValue: api
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(FeedAdminComponent);
  });

  it('oculta el buscador y la lista y conserva el selector de archivo local', () => {
    fixture.detectChanges();
    const editor = fixture.nativeElement as HTMLElement;

    expect(editor.textContent).not.toContain('Buscar archivo HTML en public/articulos');
    expect(editor.textContent).not.toContain('Nombre del archivo HTML');
    expect(editor.querySelector('input[placeholder="Buscar por nombre"]')).toBeNull();
    expect(
      editor.querySelector('input[placeholder="Los colores que más te favorecen.html"]')
    ).toBeNull();
    expect(editor.querySelector('input[type="file"]')).not.toBeNull();
    expect(editor.textContent).not.toContain('Crear experiencia cinematográfica');
    expect(editor.textContent).toContain('Insertar índice de artículos');
  });

  it('filtra los artículos por el menú asignado y muestra todos sin filtro', () => {
    const component = fixture.componentInstance;
    const articuloInicio = {
      id: 1,
      titulo: 'Artículo de inicio',
      publicado_en: '2026-01-01',
      estado: 1 as const,
      prioridad: 0,
      contenido: '<p>Inicio</p>',
      contenido_editable: true,
      archivo_html: null,
      tiene_experiencia: false,
      reglas: null,
      asignaciones: [{ menu_id: 'inicio', orden: 0 }]
    };
    const articuloConsejos = {
      ...articuloInicio,
      id: 2,
      titulo: 'Artículo de consejos',
      asignaciones: [{ menu_id: 'consejos', orden: 0 }]
    };
    component.articulos = [articuloInicio, articuloConsejos];

    component.menuFiltro = 'consejos';
    expect(component.articulosFiltrados).toEqual([articuloConsejos]);

    component.menuFiltro = '';
    expect(component.articulosFiltrados).toEqual([articuloInicio, articuloConsejos]);
  });

  it('carga el HTML seleccionado desde el equipo en el contenido', () => {
    vi.spyOn(FileReader.prototype, 'readAsText').mockImplementation(function (this: FileReader) {
      Object.defineProperty(this, 'result', {
        configurable: true,
        value: '<article><img src="imgs/portada.png"></article>'
      });
      this.dispatchEvent(new ProgressEvent('load'));
    });
    const component = fixture.componentInstance;
    const archivo = new File(['contenido'], 'articulo-local.html', { type: 'text/html' });
    const input = { files: [archivo], value: 'articulo-local.html' };

    component.seleccionarArchivoHtml({ target: input } as unknown as Event);

    expect(component.archivoHtml).toBe('articulo-local.html');
    expect(component.contenido).toBe(
      '<article><img src="/articulos/imgs/portada.png"></article>'
    );
    expect(component.mensaje).toContain('HTML cargado');
    expect(component.cargandoHtml).toBe(false);
    expect(FileReader.prototype.readAsText).toHaveBeenCalledWith(archivo);
  });

  it('finaliza la carga local y muestra un error si no se puede leer el archivo', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(FileReader.prototype, 'readAsText').mockImplementation(function (this: FileReader) {
      this.dispatchEvent(new ProgressEvent('error'));
    });
    const component = fixture.componentInstance;
    const archivo = new File(['contenido'], 'articulo-local.html', { type: 'text/html' });

    component.seleccionarArchivoHtml({
      target: { files: [archivo], value: 'articulo-local.html' }
    } as unknown as Event);

    expect(component.cargandoHtml).toBe(false);
    expect(component.error).toContain('No se pudo leer');
  });

  it('muestra el nombre de origen al editar un artículo HTML', () => {
    const component = fixture.componentInstance;
    component.editar({
      id: 1,
      titulo: 'Artículo',
      publicado_en: '2026-01-01',
      estado: 1,
      prioridad: 0,
      contenido: '<p>Contenido</p>',
      contenido_editable: true,
      archivo_html: 'PresentacionTheoriam.html',
      tiene_experiencia: false,
      reglas: null,
      asignaciones: []
    });

    expect(component.archivoHtml).toBe('PresentacionTheoriam.html');
  });

  it('inserta el índice del feed una sola vez en el contenido HTML', () => {
    const component = fixture.componentInstance;
    component.contenido = '<p>Contenido</p>';

    component.insertarIndiceArticulos();

    expect(component.contenido).toBe(
      `<p>Contenido</p>\n${MARCADOR_INDICE_FEED}`
    );
    expect(component.indiceArticulosIncluido).toBe(true);

    component.insertarIndiceArticulos();
    expect(component.contenido.match(/FEED_INDEX/g)).toHaveLength(1);
    expect(component.error).toContain('ya contiene un índice');
  });

  it('rechaza archivos que no tengan extensión HTML', () => {
    const component = fixture.componentInstance;
    const archivo = new File(['contenido'], 'articulo.txt', { type: 'text/plain' });

    component.seleccionarArchivoHtml({
      target: { files: [archivo], value: 'articulo.txt' }
    } as unknown as Event);

    expect(component.error).toContain('extensión .html');
    expect(component.cargandoHtml).toBe(false);
  });

  it('guarda la prioridad configurada para el artículo', () => {
    const component = fixture.componentInstance;
    component.titulo = 'Artículo prioritario';
    component.contenido = '<p>Contenido</p>';
    component.estado = 1;
    component.prioridad = -3;

    component.guardar();

    expect(api.crear).toHaveBeenCalledWith({
      titulo: 'Artículo prioritario',
      contenido: '<p>Contenido</p>',
      archivo_html: null,
      estado: 1,
      prioridad: -3,
      asignaciones: [{ menu_id: 'inicio', orden: -3 }],
      reglas: null
    });
  });

  it('aplica la prioridad del artículo a todos sus menús', () => {
    const component = fixture.componentInstance;
    component.titulo = 'Artículo de consejos';
    component.contenido = '<p>Contenido</p>';
    component.estado = 1;
    component.prioridad = -2;
    component.asignaciones = [{ menu_id: 'consejos', orden: 4 }];

    component.guardar();

    expect(api.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        prioridad: -2,
        asignaciones: [{ menu_id: 'consejos', orden: -2 }]
      })
    );
  });

  it('guarda el nombre del archivo HTML seleccionado', () => {
    const component = fixture.componentInstance;
    component.titulo = 'Artículo desde archivo';
    component.contenido = '<p>Contenido</p>';
    component.archivoHtml = 'articulo.html';

    component.guardar();

    expect(api.crear).toHaveBeenCalledWith(
      expect.objectContaining({ archivo_html: 'articulo.html' })
    );
  });

  it('rechaza una prioridad que no sea entera', () => {
    const component = fixture.componentInstance;
    component.titulo = 'Artículo';
    component.contenido = '<p>Contenido</p>';
    component.prioridad = 1.5;

    component.guardar();

    expect(api.crear).not.toHaveBeenCalled();
    expect(component.error).toContain('número entero');
  });

  it('elimina el artículo seleccionado después de confirmar', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const component = fixture.componentInstance;
    const articulo = {
      id: 7,
      titulo: 'Artículo para eliminar',
      publicado_en: '2026-01-01',
      estado: 1 as const,
      prioridad: 0,
      contenido: '<p>Contenido</p>',
      contenido_editable: true,
      archivo_html: null,
      tiene_experiencia: false,
      reglas: null,
      asignaciones: []
    };
    component.articulos = [articulo];
    component.editar(articulo);

    component.eliminar(articulo);

    expect(api.eliminar).toHaveBeenCalledWith(7);
    expect(component.articulos).toEqual([]);
    expect(component.seleccionado).toBeNull();
    expect(component.mensaje).toBe('Artículo eliminado.');
  });

  it('no elimina el artículo si se cancela la confirmación', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const component = fixture.componentInstance;
    const articulo = {
      id: 7,
      titulo: 'Artículo',
      publicado_en: '2026-01-01',
      estado: 1 as const,
      prioridad: 0,
      contenido: '<p>Contenido</p>',
      contenido_editable: true,
      archivo_html: null,
      tiene_experiencia: false,
      reglas: null,
      asignaciones: []
    };
    component.articulos = [articulo];

    component.eliminar(articulo);

    expect(api.eliminar).not.toHaveBeenCalled();
    expect(component.articulos).toEqual([articulo]);
  });
});

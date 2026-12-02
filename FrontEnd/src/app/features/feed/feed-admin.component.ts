import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import {
  ArticuloAdministrableFeed,
  AsignacionMenuFeed,
  CondicionFeed,
  FeedAdminApiService,
  GuardarArticuloFeed,
  ReglasFeed
} from './feed-admin-api.service';
import { MARCADOR_INDICE_FEED } from './feed.constants';
import { OpcionMenuFeed } from './feed.models';
import { MultimediaHtmlGeneratorService } from './multimedia/multimedia-html-generator.service';

type TipoAtributo = 'texto' | 'numero';

interface AtributoFeed {
  clave: string;
  etiqueta: string;
  tipo: TipoAtributo;
}

interface CondicionFormulario {
  atributo: string;
  operador: string;
  valor: string;
}

@Component({
  selector: 'app-feed-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './feed-admin.component.html',
  styleUrl: './feed-admin.component.scss'
})
export class FeedAdminComponent implements OnInit {
  private readonly api = inject(FeedAdminApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly generadorHtml = inject(MultimediaHtmlGeneratorService);
  private htmlReadVersion = 0;
  private htmlFileReader: FileReader | null = null;

  readonly atributos: AtributoFeed[] = [
    { clave: 'perfil.edad', etiqueta: 'Edad', tipo: 'numero' },
    { clave: 'perfil.id_usuario', etiqueta: 'ID de usuario (UUID)', tipo: 'texto' },
    { clave: 'perfil.sexo', etiqueta: 'Sexo', tipo: 'texto' },
    { clave: 'perfil.color_piel', etiqueta: 'Color de piel', tipo: 'texto' },
    { clave: 'perfil.peso_kg', etiqueta: 'Peso (kg)', tipo: 'numero' },
    { clave: 'perfil.estatura_cm', etiqueta: 'Estatura (cm)', tipo: 'numero' },
    { clave: 'perfil.color_cabello', etiqueta: 'Color de cabello', tipo: 'texto' },
    { clave: 'perfil.clima_principal', etiqueta: 'Clima principal', tipo: 'texto' },
    { clave: 'perfil.clima_secundario', etiqueta: 'Clima secundario', tipo: 'texto' },
    { clave: 'contexto.fecha_utc', etiqueta: 'Fecha UTC', tipo: 'texto' },
    { clave: 'contexto.hora_utc', etiqueta: 'Hora UTC', tipo: 'numero' },
    { clave: 'contexto.dia_semana', etiqueta: 'Día de semana (0=lunes)', tipo: 'numero' },
    { clave: 'contexto.idioma', etiqueta: 'Idioma del navegador', tipo: 'texto' }
  ];

  readonly estados: Array<{ valor: 0 | 1 | 2; etiqueta: string }> = [
    { valor: 0, etiqueta: 'Borrador' },
    { valor: 1, etiqueta: 'Publicado' },
    { valor: 2, etiqueta: 'Archivado' }
  ];

  articulos: ArticuloAdministrableFeed[] = [];
  menusFeed: OpcionMenuFeed[] = [];
  asignaciones: AsignacionMenuFeed[] = [{ menu_id: 'inicio', orden: 0 }];
  errorMenus: string | null = null;
  seleccionado: ArticuloAdministrableFeed | null = null;
  titulo = '';
  contenido = '';
  urlMusicaExperiencia = '';
  archivoHtml: string | null = null;
  cargandoHtml = false;
  estado: 0 | 1 | 2 = 0;
  prioridad = 0;
  segmentado = false;
  modo: 'todos' | 'alguno' = 'todos';
  condiciones: CondicionFormulario[] = [];
  cargando = false;
  guardando = false;
  error: string | null = null;
  mensaje: string | null = null;
  private experienciaHtmlPendiente: string | null = null;
  private tituloExperienciaPendiente: string | null = null;
  private contenidoExperienciaPendiente: string | null = null;

  ngOnInit(): void {
    this.cargar();
    this.cargarMenus();
  }

  get indiceArticulosIncluido(): boolean {
    return this.contenido.includes(MARCADOR_INDICE_FEED);
  }

  get experienciaPendiente(): boolean {
    return this.experienciaHtmlPendiente !== null;
  }

  insertarIndiceArticulos(): void {
    if (this.indiceArticulosIncluido) {
      this.error = 'Este artículo ya contiene un índice de artículos.';
      this.mensaje = null;
      return;
    }

    const separador = this.contenido && !this.contenido.endsWith('\n') ? '\n' : '';
    this.contenido += `${separador}${MARCADOR_INDICE_FEED}`;
    this.error = null;
    this.mensaje = 'Se agregó el índice del menú actual al contenido.';
  }

  descargarExperienciaHtml(): void {
    const documento = this.prepararExperienciaHtml();
    if (!documento) {
      return;
    }

    const url = URL.createObjectURL(new Blob([documento], { type: 'text/html;charset=utf-8' }));
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `${this.nombreArchivoExperiencia()}.html`;
    enlace.rel = 'noopener';
    enlace.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    this.error = null;
    this.mensaje =
      'Experiencia HTML descargada y preparada. Guarda el artículo para vincularla al Feed.';
  }

  previsualizarExperienciaHtml(): void {
    const documento = this.prepararExperienciaHtml();
    if (!documento) {
      return;
    }

    const url = URL.createObjectURL(new Blob([documento], { type: 'text/html;charset=utf-8' }));
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.target = '_blank';
    enlace.rel = 'noopener noreferrer';
    enlace.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    this.error = null;
    this.mensaje =
      'Vista previa abierta. Guarda el artículo para vincular esta experiencia al Feed.';
  }

  private prepararExperienciaHtml(): string | null {
    if (!this.validarEntradaExperiencia()) {
      return null;
    }

    const documento = this.generadorHtml.generar(
      this.titulo,
      this.contenido,
      this.urlMusicaExperiencia
    );
    this.experienciaHtmlPendiente = documento;
    this.tituloExperienciaPendiente = this.titulo;
    this.contenidoExperienciaPendiente = this.contenido;
    this.error = null;
    return documento;
  }

  private validarEntradaExperiencia(): boolean {
    if (!this.titulo.trim()) {
      this.error = 'Escribe el título del artículo antes de generar la experiencia.';
      this.mensaje = null;
      return false;
    }
    if (!this.contenido.trim()) {
      this.error = 'Agrega el contenido HTML antes de generar la experiencia.';
      this.mensaje = null;
      return false;
    }
    if (this.urlMusicaExperiencia.trim()) {
      try {
        const url = new URL(this.urlMusicaExperiencia.trim());
        if (!['http:', 'https:'].includes(url.protocol)) {
          throw new Error('protocolo');
        }
      } catch {
        this.error = 'La música debe tener una URL válida que comience con http:// o https://.';
        this.mensaje = null;
        return false;
      }
    }
    return true;
  }

  private nombreArchivoExperiencia(): string {
    const nombre = this.titulo
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return nombre || 'experiencia-multimedia';
  }

  cargar(): void {
    this.cargando = true;
    this.error = null;
    this.api.listar().subscribe({
      next: (articulos) => {
        this.articulos = articulos;
        this.cargando = false;
      },
      error: (error) => {
        this.cargando = false;
        this.error = error?.error?.mensaje || 'No se pudieron cargar los artículos del Feed.';
      }
    });
  }

  nuevo(): void {
    this.cancelarCargaHtml();
    this.seleccionado = null;
    this.titulo = '';
    this.contenido = '';
    this.urlMusicaExperiencia = '';
    this.experienciaHtmlPendiente = null;
    this.tituloExperienciaPendiente = null;
    this.contenidoExperienciaPendiente = null;
    this.archivoHtml = null;
    this.estado = 0;
    this.prioridad = 0;
    this.segmentado = false;
    this.asignaciones = this.menusFeed.some((menu) => menu.id === 'inicio')
      ? [{ menu_id: 'inicio', orden: 0 }]
      : [];
    this.modo = 'todos';
    this.condiciones = [];
    this.error = null;
    this.mensaje = null;
  }

  editar(articulo: ArticuloAdministrableFeed): void {
    this.cancelarCargaHtml();
    this.seleccionado = articulo;
    this.titulo = articulo.titulo;
    this.contenido = articulo.contenido;
    this.urlMusicaExperiencia = '';
    this.experienciaHtmlPendiente = null;
    this.tituloExperienciaPendiente = null;
    this.contenidoExperienciaPendiente = null;
    this.archivoHtml = articulo.archivo_html;
    this.estado = articulo.estado;
    this.prioridad = articulo.prioridad;
    this.asignaciones = (articulo.asignaciones ?? []).map((asignacion) => ({ ...asignacion }));
    this.segmentado = articulo.reglas !== null;
    this.modo = articulo.reglas?.modo ?? 'todos';
    this.condiciones = (articulo.reglas?.condiciones ?? []).map((condicion) => ({
      atributo: condicion.atributo,
      operador: condicion.operador,
      valor: this.mostrarValor(condicion.valor)
    }));
    this.error = null;
    this.mensaje = null;
  }

  seleccionarArchivoHtml(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo) {
      return;
    }
    if (!archivo.name.toLowerCase().endsWith('.html')) {
      this.error = 'Selecciona un archivo con extensión .html.';
      this.mensaje = null;
      return;
    }

    this.cancelarCargaHtml();
    this.archivoHtml = archivo.name;
    this.error = null;
    this.mensaje = null;
    this.cargandoHtml = true;
    const readVersion = ++this.htmlReadVersion;
    const lector = new FileReader();
    this.htmlFileReader = lector;
    lector.onload = () => {
      if (readVersion !== this.htmlReadVersion) {
        return;
      }
      if (typeof lector.result !== 'string') {
        this.error = `No se pudo leer "${archivo.name}" como texto HTML.`;
        this.cargandoHtml = false;
        this.htmlFileReader = null;
        return;
      }
      this.contenido = this.normalizarImagenesHtml(lector.result, archivo.name);
      this.mensaje = `HTML cargado desde "${archivo.name}". Guarda el artículo para aplicar los cambios.`;
      this.cargandoHtml = false;
      this.htmlFileReader = null;
    };
    lector.onerror = () => {
      if (readVersion !== this.htmlReadVersion) {
        return;
      }
      console.error('No fue posible leer el archivo HTML seleccionado:', lector.error);
      this.error = `No se pudo leer "${archivo.name}". Intenta seleccionar el archivo de nuevo.`;
      this.cargandoHtml = false;
      this.htmlFileReader = null;
    };
    lector.onabort = () => {
      if (readVersion !== this.htmlReadVersion) {
        return;
      }
      this.error = `Se canceló la lectura de "${archivo.name}".`;
      this.cargandoHtml = false;
      this.htmlFileReader = null;
    };
    lector.readAsText(archivo);
  }

  private cargarMenus(): void {
    this.api
      .listarMenus()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (menus) => {
          this.menusFeed = menus.filter((menu) => menu.destino === 'feed');
          this.errorMenus = null;
          if (!this.seleccionado && this.asignaciones.length === 0) {
            const inicio = this.menusFeed.find((menu) => menu.id === 'inicio');
            if (inicio) {
              this.asignaciones = [{ menu_id: inicio.id, orden: 0 }];
            }
          }
        },
        error: (error) => {
          console.error('No fue posible cargar los menús del feed:', error);
          this.errorMenus = 'No se pudieron cargar los menús disponibles para los artículos.';
        }
      });
  }

  estaAsignado(menuId: string): boolean {
    return this.asignaciones.some((asignacion) => asignacion.menu_id === menuId);
  }

  cambiarAsignacion(menuId: string, seleccionado: boolean): void {
    if (seleccionado && !this.estaAsignado(menuId)) {
      this.asignaciones.push({ menu_id: menuId, orden: 0 });
    } else if (!seleccionado) {
      this.asignaciones = this.asignaciones.filter(
        (asignacion) => asignacion.menu_id !== menuId
      );
    }
  }

  etiquetaMenu(menuId: string): string {
    return this.menusFeed.find((menu) => menu.id === menuId)?.etiqueta ?? menuId;
  }

  private normalizarImagenesHtml(html: string, nombreArchivo: string): string {
    const documento = new DOMParser().parseFromString(html, 'text/html');
    const urlBase = new URL(
      `/articulos/${encodeURIComponent(nombreArchivo)}`,
      document.baseURI
    );

    for (const recurso of documento.querySelectorAll('img[src], source[src]')) {
      const origen = recurso.getAttribute('src')?.trim();
      if (origen) {
        recurso.setAttribute('src', this.normalizarUrlImagen(origen, urlBase));
      }
    }

    for (const recurso of documento.querySelectorAll('img[srcset], source[srcset]')) {
      const srcset = recurso.getAttribute('srcset');
      if (srcset && !/data:/i.test(srcset)) {
        recurso.setAttribute(
          'srcset',
          srcset
            .split(',')
            .map((candidato) => {
              const [origen, ...descriptor] = candidato.trim().split(/\s+/);
              return origen
                ? `${this.normalizarUrlImagen(origen, urlBase)} ${descriptor.join(' ')}`.trim()
                : candidato.trim();
            })
            .join(', ')
        );
      }
    }

    return documento.body.innerHTML;
  }

  private normalizarUrlImagen(origen: string, urlBase: URL): string {
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(origen)) {
      return origen;
    }

    const urlImagen = new URL(origen, urlBase);
    return `${urlImagen.pathname}${urlImagen.search}${urlImagen.hash}`;
  }

  agregarCondicion(): void {
    this.condiciones.push({
      atributo: 'perfil.sexo',
      operador: 'eq',
      valor: ''
    });
    this.segmentado = true;
  }

  segmentacionCambiada(): void {
    if (this.segmentado && this.condiciones.length === 0) {
      this.agregarCondicion();
    }
  }

  quitarCondicion(indice: number): void {
    this.condiciones.splice(indice, 1);
  }

  cambiarAtributo(condicion: CondicionFormulario): void {
    condicion.operador = 'eq';
    condicion.valor = '';
  }

  esNumerico(condicion: CondicionFormulario): boolean {
    return this.atributos.find((item) => item.clave === condicion.atributo)?.tipo === 'numero';
  }

  esIdUsuario(condicion: CondicionFormulario): boolean {
    return condicion.atributo === 'perfil.id_usuario';
  }

  guardar(): void {
    if (this.guardando || this.cargandoHtml) {
      return;
    }

    this.error = null;
    this.mensaje = null;
    if (!this.titulo.trim()) {
      this.error = 'Escribe el título del artículo.';
      return;
    }
    if (
      this.experienciaHtmlPendiente &&
      (this.titulo !== this.tituloExperienciaPendiente ||
        this.contenido !== this.contenidoExperienciaPendiente)
    ) {
      this.error = 'El título o contenido cambió. Genera de nuevo la experiencia antes de guardar.';
      return;
    }
    if (!this.seleccionado && !this.contenido.trim()) {
      this.error = 'Escribe el contenido del artículo.';
      return;
    }
    if (
      !Number.isInteger(this.prioridad) ||
      this.prioridad < -2147483648 ||
      this.prioridad > 2147483647
    ) {
      this.error = 'La prioridad debe ser un número entero entre -2147483648 y 2147483647.';
      return;
    }
    const reglas = this.obtenerReglas();
    if (typeof reglas === 'string') {
      this.error = reglas;
      return;
    }

    const articulo: GuardarArticuloFeed = {
      titulo: this.titulo.trim(),
      estado: this.estado,
      prioridad: this.prioridad,
      archivo_html: this.archivoHtml,
      asignaciones: this.asignaciones.map(({ menu_id }) => ({
        menu_id,
        orden: this.prioridad
      })),
      reglas
    };
    if (!this.seleccionado || this.seleccionado.contenido_editable) {
      articulo.contenido = this.contenido;
    }

    this.guardando = true;
    const peticion = this.seleccionado
      ? this.api.actualizar(this.seleccionado.id, articulo)
      : this.api.crear(articulo);
    peticion.subscribe({
      next: ({ id }) => {
        const mensaje = this.estado === 1
          ? 'Artículo publicado en el Feed.'
          : 'Artículo guardado.';
        if (!this.experienciaHtmlPendiente) {
          this.finalizarGuardado(mensaje);
          return;
        }

        const documentoExperiencia = this.experienciaHtmlPendiente;
        this.seleccionado = {
          id,
          titulo: articulo.titulo,
          publicado_en: new Date().toISOString(),
          estado: articulo.estado,
          prioridad: articulo.prioridad,
          contenido: articulo.contenido ?? this.contenido,
          contenido_editable: true,
          archivo_html: articulo.archivo_html ?? null,
          tiene_experiencia: false,
          reglas: articulo.reglas,
          asignaciones: articulo.asignaciones
        };
        this.api.guardarExperiencia(id, documentoExperiencia).subscribe({
          next: () => this.finalizarGuardado(`${mensaje} Experiencia vinculada al artículo.`),
          error: (error) => {
            this.guardando = false;
            console.error('El artículo se guardó, pero no se pudo vincular la experiencia:', error);
            this.cargar();
            this.error =
              'El artículo se guardó, pero no se pudo vincular la experiencia. Puedes volver a pulsar Guardar para reintentar.';
            this.mensaje = null;
          }
        });
      },
      error: (error) => {
        this.guardando = false;
        this.error = error?.error?.mensaje || 'No se pudo guardar el artículo.';
      }
    });
  }

  private finalizarGuardado(mensaje: string): void {
    this.guardando = false;
    this.nuevo();
    this.mensaje = mensaje;
    this.cargar();
  }

  etiquetaEstado(estado: number): string {
    return this.estados.find((item) => item.valor === estado)?.etiqueta ?? 'Desconocido';
  }

  resumenReglas(articulo: ArticuloAdministrableFeed): string {
    if (!articulo.reglas) {
      return 'Todos los usuarios';
    }
    return `${articulo.reglas.condiciones.length} condición(es) · ${
      articulo.reglas.modo === 'todos' ? 'deben cumplirse todas' : 'se cumple alguna'
    }`;
  }

  private obtenerReglas(): ReglasFeed | null | string {
    if (!this.segmentado) {
      return null;
    }
    if (!this.condiciones.length) {
      return 'Agrega al menos una condición o desactiva la segmentación.';
    }

    const condiciones: CondicionFeed[] = [];
    for (const condicion of this.condiciones) {
      if (this.esIdUsuario(condicion)) {
        if (
          condicion.operador !== 'eq' ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            condicion.valor.trim()
          )
        ) {
          return 'Ingresa un ID de usuario válido (UUID) para asignar el artículo.';
        }
      }
      if (condicion.operador === 'exists') {
        if (!['true', 'false'].includes(condicion.valor)) {
          return 'Selecciona si el atributo debe estar informado.';
        }
        condiciones.push({
          atributo: condicion.atributo,
          operador: condicion.operador,
          valor: condicion.valor === 'true'
        });
        continue;
      }
      if (!condicion.valor.trim()) {
        return 'Completa el valor de cada condición.';
      }

      const esLista = condicion.operador === 'in' || condicion.operador === 'not_in';
      const valor = this.esNumerico(condicion)
        ? this.convertirNumero(condicion.valor, esLista)
        : this.convertirTexto(condicion.valor, condicion.operador);
      if (valor === null) {
        return `El valor para "${this.nombreAtributo(condicion.atributo)}" debe ser numérico.`;
      }
      if (Array.isArray(valor) && valor.length === 0) {
        return 'Escribe al menos un valor para la condición de lista.';
      }
      condiciones.push({
        atributo: condicion.atributo,
        operador: condicion.operador,
        valor
      });
    }
    if (
      this.modo !== 'todos' &&
      condiciones.some((condicion) => condicion.atributo === 'perfil.id_usuario')
    ) {
      return 'Para asignar un artículo a una persona, todas las condiciones deben cumplirse.';
    }
    return { modo: this.modo, condiciones };
  }

  private convertirNumero(valor: string, esLista: boolean): number | number[] | null {
    const valores = valor.split(',').map((item) => Number(item.trim()));
    if (!valores.length || valores.some((item) => !Number.isFinite(item))) {
      return null;
    }
    return esLista ? valores : valores[0];
  }

  private convertirTexto(valor: string, operador: string): string | string[] {
    if (operador === 'in' || operador === 'not_in') {
      return valor.split(',').map((item) => item.trim()).filter(Boolean);
    }
    return valor.trim();
  }

  private nombreAtributo(clave: string): string {
    return this.atributos.find((item) => item.clave === clave)?.etiqueta ?? clave;
  }

  private mostrarValor(valor: unknown): string {
    return Array.isArray(valor) ? valor.join(', ') : String(valor ?? '');
  }

  private cancelarCargaHtml(): void {
    this.htmlReadVersion += 1;
    this.htmlFileReader?.abort();
    this.htmlFileReader = null;
    this.cargandoHtml = false;
  }
}

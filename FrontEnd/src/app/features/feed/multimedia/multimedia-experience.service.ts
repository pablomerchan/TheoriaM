import { Injectable } from '@angular/core';

import { ArticuloFeed, BloqueFeed } from '../feed.models';
import { MultimediaScene } from './models/multimedia-experience.models';

@Injectable({
  providedIn: 'root'
})
export class MultimediaExperienceService {
  puedeAbrirExperiencia(articulo: ArticuloFeed): boolean {
    const titulo = articulo.titulo.trim().toLocaleLowerCase('es');
    return (
      titulo.includes('el estilo') ||
      this.obtenerImagenes(articulo).length > 0 ||
      this.contieneImagenesEnHtml(articulo) ||
      this.obtenerTextos(articulo).length > 0
    );
  }

  crearEscenas(articulo: ArticuloFeed): MultimediaScene[] {
    const imagenes = this.obtenerImagenes(articulo);
    const principal = imagenes[0]?.url;
    const altPrincipal = imagenes[0]?.alt ?? articulo.titulo;
    const titulo = articulo.titulo.trim();
    const contenido = this.obtenerTextos(articulo);
    const estructura = this.obtenerEstructura(articulo);

    if (titulo.toLocaleLowerCase('es').includes('el estilo')) {
      return this.crearEscenasEstilo(principal, altPrincipal);
    }

    const cover: MultimediaScene = {
      id: 'scene-cover',
      type: 'cover',
      title: titulo,
      subtitle: estructura.introduccion?.slice(0, 100) ?? 'Una experiencia editorial',
      text: estructura.introduccion ?? contenido[0],
      image: principal,
      imageAlt: altPrincipal,
      duration: 9000,
      narration: `${titulo}. ${estructura.introduccion ?? contenido[0] ?? ''}`,
      animation: 'zoom',
      layout: 'cinematic',
      highlights: estructura.conceptos.slice(0, 3)
    };

    const escenasContenido: MultimediaScene[] = [];
    const secciones = estructura.secciones.slice(0, 5);

    secciones.forEach((seccion, indice) => {
      const imagen = imagenes[indice % Math.max(imagenes.length, 1)];
      const esFinal = indice === secciones.length - 1;
      escenasContenido.push({
        id: `scene-${indice + 2}`,
        type: indice === 0
          ? 'introduction'
          : esFinal
            ? 'conclusion'
            : 'content',
        title: seccion.titulo,
        subtitle: seccion.titulo,
        text: seccion.texto,
        image: imagen?.url,
        imageAlt: imagen?.alt ?? titulo,
        duration: seccion.texto.length > 180 ? 11000 : 9000,
        narration: `${seccion.titulo}. ${seccion.texto}`,
        animation: (['slide', 'zoom', 'fade'] as const)[indice % 3],
        layout: indice % 3 === 0 ? 'cinematic' : indice % 3 === 1 ? 'split' : 'minimal',
        highlights: indice === 0 ? estructura.conceptos.slice(0, 4) : undefined
      });
    });

    if (estructura.cita) {
      const imagen = imagenes[(secciones.length + 1) % Math.max(imagenes.length, 1)];
      escenasContenido.push({
        id: `scene-quote`,
        type: 'quote',
        title: 'Una reflexión',
        subtitle: estructura.cita,
        text: 'Una idea que resume el sentido del artículo.',
        image: imagen?.url,
        imageAlt: imagen?.alt ?? titulo,
        duration: 9000,
        narration: `Una reflexión: ${estructura.cita}`,
        animation: 'fade',
        layout: 'quote'
      });
    }

    escenasContenido.push({
      id: 'scene-ending',
      type: 'ending',
      title: 'El cierre',
      subtitle: estructura.conclusion ?? 'Continúa leyendo',
      text: 'El artículo completo sigue disponible. Puedes volver al contenido original en cualquier momento.',
      image: principal,
      imageAlt: altPrincipal,
      duration: 7000,
      narration: `${estructura.conclusion ?? 'Continúa leyendo'}. Continúa consultando el artículo completo: ${titulo}.`,
      animation: 'fade',
      layout: 'minimal'
    });

    return [cover, ...escenasContenido];
  }

  private crearEscenasEstilo(principal: string | undefined, altPrincipal: string): MultimediaScene[] {
    const imagenes = [
      principal,
      'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1800&q=85',
      'https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?auto=format&fit=crop&w=1800&q=85',
      principal,
      'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=1800&q=85',
      principal,
      'https://images.unsplash.com/photo-1515885390388-3e8e6f9b2f8a?auto=format&fit=crop&w=1800&q=85'
    ];

    return [
      this.escena('cover', 'El estilo', 'Mucho más que la ropa.', 'Un lenguaje no verbal y una forma de expresión personal.', imagenes[0], altPrincipal, 8000, 'cover', 'cinematic', ['Identidad', 'Autenticidad', 'Expresión']),
      this.escena('identity', 'Identidad', '¿Qué comunica tu estilo?', 'El estilo comunica quiénes somos, qué valoramos y cómo nos relacionamos con el mundo.', imagenes[1], 'Estilo personal', 9000, 'introduction', 'split'),
      this.escena('authenticity', 'Autenticidad', 'Una firma personal.', 'Mantener una expresión reconocible a través de elecciones estéticas que reflejan la esencia propia, más allá de las tendencias.', imagenes[2], 'Autenticidad y coherencia', 10000, 'highlights', 'cinematic', ['Esencia propia', 'Coherencia']),
      this.escena('adaptability', 'Adaptabilidad', 'Expresarse. Adaptarse.', 'El estilo encuentra equilibrio entre la expresión individual y el contexto social, profesional o cultural.', imagenes[3], 'Adaptabilidad y contexto', 9000, 'content', 'split'),
      this.escena('visual', 'Narrativa visual', 'Cada detalle cuenta una historia.', 'Prendas, colores, texturas y siluetas transmiten gustos, actitudes y emociones.', imagenes[4], 'Narrativa visual', 9000, 'highlights', 'cinematic', ['Color', 'Textura', 'Silueta']),
      this.escena('comparison', 'Moda vs. estilo', 'La moda cambia.', 'El estilo se cultiva. La moda es efímera; el estilo perdura a través del autoconocimiento.', imagenes[5], 'Moda y estilo', 10000, 'comparison', 'split'),
      this.escena('quote', 'Reflexión', 'El estilo es una manera de decir quién eres, sin tener que hablar.', 'Tu estilo puede cambiar y crecer contigo mientras refleja tu propia historia.', imagenes[6], 'Expresión personal', 9000, 'quote', 'quote')
    ];
  }

  private escena(
    id: string,
    title: string,
    subtitle: string,
    text: string,
    image: string | undefined,
    imageAlt: string,
    duration: number,
    type: MultimediaScene['type'],
    layout: MultimediaScene['layout'],
    highlights?: string[]
  ): MultimediaScene {
    return {
      id: `scene-${id}`,
      type,
      title,
      subtitle,
      text,
      image,
      imageAlt,
      duration,
      narration: `${subtitle} ${text}`,
      animation: type === 'quote' ? 'fade' : 'zoom',
      layout,
      highlights
    };
  }

  private obtenerImagenes(articulo: ArticuloFeed): Array<{ url: string; alt: string }> {
    const imagenes = articulo.bloques
      .filter((bloque) => bloque.tipo === 'imagen')
      .map((bloque) => ({
        url: typeof bloque.payload['url'] === 'string' ? bloque.payload['url'] : '',
        alt: typeof bloque.payload['alt'] === 'string' ? bloque.payload['alt'] : articulo.titulo
      }))
      .filter((imagen) => imagen.url.length > 0);

    if (imagenes.length > 0) {
      return imagenes;
    }

    if (typeof DOMParser === 'undefined') {
      return [];
    }

    const imagenesHtml: Array<{ url: string; alt: string }> = [];
    for (const bloque of articulo.bloques) {
      const contenido = bloque.payload['contenido'];
      if (typeof contenido !== 'string') {
        continue;
      }
      const documento = new DOMParser().parseFromString(contenido, 'text/html');
      documento.querySelectorAll('img[src]').forEach((imagen) => {
        const url = imagen.getAttribute('src')?.trim();
        if (url) {
          imagenesHtml.push({
            url,
            alt: imagen.getAttribute('alt')?.trim() || articulo.titulo
          });
        }
      });
    }
    return imagenesHtml;
  }

  private contieneImagenesEnHtml(articulo: ArticuloFeed): boolean {
    if (typeof DOMParser === 'undefined') {
      return false;
    }
    return articulo.bloques.some((bloque) => {
      const contenido = bloque.payload['contenido'];
      if (typeof contenido !== 'string') {
        return false;
      }
      const documento = new DOMParser().parseFromString(contenido, 'text/html');
      return documento.querySelector('img[src]') !== null;
    });
  }

  private obtenerEstructura(articulo: ArticuloFeed): {
    introduccion: string | null;
    secciones: Array<{ titulo: string; texto: string }>;
    conceptos: string[];
    cita: string | null;
    conclusion: string | null;
  } {
    const parrafos: string[] = [];
    const conceptos: string[] = [];
    const secciones: Array<{ titulo: string; texto: string }> = [];
    const citas: string[] = [];
    let tituloActual = 'Idea principal';

    if (typeof DOMParser !== 'undefined') {
      for (const bloque of articulo.bloques) {
        if (bloque.tipo !== 'texto') {
          continue;
        }
        const contenido = bloque.payload['contenido'];
        if (typeof contenido !== 'string') {
          continue;
        }

        const documento = new DOMParser().parseFromString(contenido, 'text/html');
        documento.body.childNodes.forEach((nodo) => {
          if (!(nodo instanceof HTMLElement)) {
            return;
          }
          const texto = (nodo.textContent ?? '').replace(/\s+/g, ' ').trim();
          if (!texto) {
            return;
          }

          if (/^H[1-3]$/.test(nodo.tagName)) {
            tituloActual = texto;
            if (nodo.tagName !== 'H1') {
              conceptos.push(texto);
            }
            return;
          }
          if (nodo.tagName === 'BLOCKQUOTE') {
            citas.push(texto);
            return;
          }
          if (nodo.tagName === 'P') {
            parrafos.push(texto);
            const ultimaSeccion = secciones[secciones.length - 1];
            if (!ultimaSeccion || ultimaSeccion.titulo !== tituloActual) {
              secciones.push({ titulo: tituloActual, texto });
            } else {
              ultimaSeccion.texto = `${ultimaSeccion.texto} ${texto}`;
            }
          }
        });
      }
    }

    if (secciones.length === 0) {
      const textos = this.obtenerTextos(articulo);
      textos.forEach((texto, indice) => {
        if (indice === 0) {
          parrafos.push(texto);
        } else {
          secciones.push({
            titulo: this.extraerTitulo(texto, indice),
            texto
          });
        }
      });
    }

    const seccionesUnicas = secciones
      .filter((seccion, indice, todas) =>
        seccion.texto.length > 0 &&
        todas.findIndex((otra) => otra.titulo === seccion.titulo) === indice
      )
      .slice(0, 5);

    return {
      introduccion: parrafos[0] ?? null,
      secciones: seccionesUnicas,
      conceptos: [...new Set(conceptos)].slice(0, 4),
      cita: citas[0] ?? null,
      conclusion: parrafos[parrafos.length - 1] ?? null
    };
  }

  private obtenerTextos(articulo: ArticuloFeed): string[] {
    const textos: string[] = [];
    for (const bloque of articulo.bloques) {
      if (bloque.tipo !== 'texto') {
        continue;
      }
      const contenido = bloque.payload['contenido'];
      if (typeof contenido !== 'string' || contenido.trim().length === 0) {
        continue;
      }

      if (typeof DOMParser !== 'undefined') {
        const documento = new DOMParser().parseFromString(contenido, 'text/html');
        const elementos = documento.querySelectorAll('h1, h2, h3, p, blockquote');
        elementos.forEach((elemento) => {
          const texto = (elemento.textContent ?? '').replace(/\s+/g, ' ').trim();
          if (texto.length > 0 && !textos.includes(texto)) {
            textos.push(texto);
          }
        });
      } else {
        const texto = this.textoPlano(bloque);
        if (texto.length > 0) {
          textos.push(texto);
        }
      }
    }
    return textos;
  }

  private textoPlano(bloque: BloqueFeed): string {
    const contenido = bloque.payload['contenido'];
    if (typeof contenido !== 'string') {
      return '';
    }
    if (typeof DOMParser === 'undefined') {
      return contenido.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    }
    const documento = new DOMParser().parseFromString(contenido, 'text/html');
    return (documento.body.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  private extraerTitulo(texto: string, indice: number): string {
    const frase = texto.split(/[.!?]/)[0]?.trim();
    if (frase && frase.length <= 70) {
      return frase;
    }
    return `Idea principal ${indice}`;
  }
}

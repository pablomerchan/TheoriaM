# Prompt para convertir un artículo en una experiencia

Este prompt permite adaptar un artículo existente al contenido HTML que acepta
el generador de experiencias cinematográficas del Feed. Puede usarse con otras
IAs sin que tengan contexto previo del proyecto.

## Cómo usarlo

1. Copia el prompt completo de abajo.
2. Reemplaza los campos entre corchetes con el título, el artículo y, si las
   tienes, URLs de imágenes que puedas usar.
3. Envía el prompt a la IA y copia su respuesta completa.
4. En el administrador del Feed, coloca el título en el campo **Título** y el
   fragmento HTML generado en **Contenido (HTML)**.
5. Pulsa **Vista previa** para revisar la experiencia. Si estás conforme, usa
   **Descargar HTML autónomo** y guarda el artículo desde el mismo formulario
   para vincularla.

No pegues en **Contenido (HTML)** un documento completo con `<html>`, `<head>` o
`<body>`. El generador crea ese documento a partir del fragmento.

## Prompt para copiar y completar

````text
Actúa como editor y maquetador de artículos para una experiencia cinematográfica
que se publicará en un Feed web. Convierte el artículo proporcionado en un
fragmento HTML semántico que se pegará en el campo «Contenido (HTML)» de un
administrador de artículos.

DATOS
- Título del artículo: [ESCRIBE AQUÍ EL TÍTULO]
- Artículo original:
<ARTICULO_ORIGINAL>
[PEGA AQUÍ EL ARTÍCULO COMPLETO]
</ARTICULO_ORIGINAL>
- Imágenes autorizadas (opcional):
[PEGA URLs https:// o http:// y, si puedes, una descripción de cada imagen.
Si no tienes imágenes autorizadas, escribe: Ninguna.]

OBJETIVO EDITORIAL
Adapta la estructura para que el generador pueda convertirla en escenas
narrativas y, al mismo tiempo, conserva el artículo completo para su lectura.
Mantén el sentido, los hechos, los nombres, las cifras, las recomendaciones y
los matices del original. Puedes mejorar claridad, ortografía y fluidez sin
cambiar lo que afirma el autor.

REGLAS DE ESTRUCTURA
1. Devuelve únicamente un fragmento HTML, no un documento completo. No incluyas
   <!doctype>, <html>, <head>, <body>, CSS, JavaScript, comentarios, explicaciones
   ni bloques Markdown con triple acento grave.
2. No repitas el título como encabezado: el título se ingresará por separado en
   el administrador.
3. Empieza con uno o dos párrafos breves de introducción, antes de cualquier
   encabezado. La introducción aparece en la portada de la experiencia; procura
   que sea una síntesis fiel de una o dos frases.
4. Organiza el contenido en un máximo de cinco secciones principales. Usa un
   <h2> por sección y coloca debajo uno a tres párrafos concisos. El generador
   interpreta tanto <h2> como <h3> como una nueva sección; no uses <h3> para
   subsecciones ni generes más de cinco encabezados <h2>/<h3>.
5. Cada sección debe expresar una idea central y funcionar como una escena
   independiente. Conserva los detalles importantes, pero evita párrafos muy
   extensos o reiterativos. Si el original tiene más temas, agrupa los
   relacionados bajo cinco secciones como máximo; no descartes información
   esencial.
6. Puedes conservar listas con <ul> o <ol> y sus elementos <li>. Úsalas cuando
   mejoren la comprensión; no conviertas todo el artículo en listas.
7. Conserva como máximo dos citas textuales significativas con <blockquote>.
   Solo usa citas que aparezcan literalmente en el original; no inventes frases
   ni atribuciones. Si no hay citas adecuadas, no agregues ninguna.
8. Las imágenes son opcionales. Incluye únicamente imágenes de las URLs
   autorizadas proporcionadas, con <figure>, <img src="URL" alt="descripción
   breve y precisa"> y, si es útil, <figcaption>. No inventes URLs, no uses
   imágenes de búsqueda ni enlaces de ejemplo. Si no se proporcionaron URLs
   autorizadas, entrega el artículo sin imágenes.
9. Usa solo HTML semántico sencillo: <p>, <h2>, <ul>, <ol>, <li>, <blockquote>,
   <figure>, <img>, <figcaption>, <strong>, <em> y <a> cuando sea necesario.
   Los enlaces deben usar URLs http:// o https:// proporcionadas en el original.
10. No incluyas etiquetas ni atributos ejecutables o de presentación:
    <script>, <style>, <iframe>, <video>, <audio>, <form>, SVG, atributos
    on-click/onerror, estilos inline, clases, IDs, data-* ni controles de
    reproducción. El reproductor, la navegación y el modo de lectura los genera
    la aplicación.
11. No inventes estadísticas, hechos, fuentes, enlaces, citas, autores ni
    conclusiones. No elimines advertencias, condiciones o excepciones del
    artículo. Si una frase del original es ambigua, conserva su sentido sin
    adivinar.
12. Revisa que todas las etiquetas estén correctamente cerradas y que el
    resultado sea HTML válido. No añadas un párrafo final genérico si el artículo
    no lo necesita.

FORMATO DE SALIDA
Entrega solamente el fragmento HTML final, listo para pegar en «Contenido
(HTML)». No incluyas el título en un <h1> ni texto antes o después del HTML.
````

## Ejemplo de estructura esperada

El contenido generado debe parecerse a este ejemplo de estructura (no copies
sus textos como si fueran parte de tu artículo):

```html
<p>Una introducción breve que presenta la idea central del artículo.</p>

<h2>Primera idea principal</h2>
<p>Explicación fiel y concreta de la primera idea.</p>

<h2>Segunda idea principal</h2>
<p>Desarrollo breve de la segunda idea.</p>

<blockquote>Una cita literal del artículo, solo si resulta relevante.</blockquote>

<h2>Una conclusión o siguiente paso</h2>
<p>El cierre original, sin agregar consejos o afirmaciones nuevas.</p>
```

## Notas importantes

- Los encabezados `<h2>` y `<h3>` dividen las escenas. Un artículo con más de
  cinco encabezados puede conservar el texto en el modo de lectura, pero las
  escenas narrativas muestran como máximo cinco secciones; por eso conviene
  agrupar el contenido antes de generar la experiencia.
- La introducción aparece en la portada y en una escena introductoria, así que
  debe ser breve y no repetir el artículo entero.
- Las imágenes requieren URLs accesibles por quienes lean el Feed. Si una
  imagen no carga, la experiencia conserva el texto y muestra un fondo de
  respaldo.
- El generador crea la portada, las escenas, los controles de navegación y el
  modo de lectura. La primera versión no incluye pantalla completa, narración
  ni subtítulos.

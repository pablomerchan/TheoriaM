# Publicar un artículo como historia

Sigue estos pasos para crear un artículo y mostrarlo como una experiencia
cinematográfica en el Feed.

## Antes de empezar

- Debes tener acceso de webmaster al administrador del Feed.
- Ten a mano el título y el texto completo del artículo.
- Para convertir el artículo a HTML, usa el prompt de
  [publicar_historia.md](./publicar_historia.md). Si tienes imágenes, utiliza
  solo URLs accesibles y autorizadas.

## Pasos

1. **Abre el administrador.** Entra a Webmaster y abre **Administrar artículos
   del Feed**.

2. **Crea un artículo nuevo.** Pulsa **Nuevo**. Completa el campo **Título**.

3. **Prepara el contenido.** Abre
   [publicar_historia.md](./publicar_historia.md), copia el prompt, reemplaza
   los campos de título y artículo, y envíalo a la IA. Copia la respuesta HTML
   completa.

4. **Pega el contenido.** Pega únicamente el fragmento HTML que devolvió la IA
   en **Contenido (HTML)**. No pegues un documento completo que empiece con
   `<!doctype html>` o contenga `<html>`, `<head>` o `<body>`.

5. **Revisa la historia.** Pulsa **Vista previa**. Se abrirá la experiencia en
   otra pestaña. Revisa el título, las escenas, el texto y las imágenes; vuelve
   al administrador cuando termines.

6. **Regenera si haces cambios.** Si modificas el título o el contenido después
   de la vista previa, vuelve a pulsar **Vista previa** o **Descargar HTML
   autónomo**. La experiencia debe generarse de nuevo para coincidir con el
   artículo. Descargar el archivo es opcional; la experiencia queda preparada
   en el formulario y no necesitas volver a cargar ese archivo.

7. **Elige dónde se mostrará.** En **Menús donde se muestra**, deja marcado
   **Inicio** para que aparezca en el Feed principal o selecciona los menús que
   correspondan.

8. **Publica.** En **Estado**, selecciona **Publicado**. Si quieres que todas
   las personas que ven el menú puedan acceder, deja desactivada la opción de
   segmentación **Mostrar solo a usuarios que cumplan condiciones**.

9. **Guarda y vincula la historia.** Pulsa **Guardar y publicar** y espera el
   mensaje de confirmación de que el artículo se publicó y la experiencia quedó
   vinculada. No pulses **Limpiar** mientras se está guardando.

10. **Comprueba el resultado.** Abre el Feed y revisa el artículo en el menú
    seleccionado. La experiencia aparecerá dentro del artículo. Si la carga de
    la experiencia falla, el contenido del artículo sirve como alternativa.

## Si ocurre un problema al guardar

- Si aparece un aviso para volver a generar la experiencia, el título o el
  contenido cambió después de la última vista previa. Genera otra vez y vuelve
  a guardar.
- Si indica que el artículo se guardó, pero no se pudo vincular la experiencia,
  usa **Guardar y publicar** de nuevo para reintentar la vinculación. No crees
  otro artículo para resolverlo.
- Si no ves el artículo en el Feed, confirma que **Estado** esté en **Publicado**
  y que esté seleccionado el menú correcto.

## Resumen rápido

**Nuevo → Título → Generar el HTML con la IA → Pegar en Contenido (HTML) →
Vista previa → Seleccionar menú → Estado: Publicado → Guardar y publicar.**

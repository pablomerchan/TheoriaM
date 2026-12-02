/* Almacena una experiencia HTML generada y la vincula al artículo del Feed.
   Ejecutar después de 007_feed_archivo_html.sql en la base TheoriaM. */
USE [TheoriaM];
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

IF OBJECT_ID(N'tm_feed.articulo_experiencia', N'U') IS NULL
BEGIN
    CREATE TABLE [tm_feed].[articulo_experiencia]
    (
        articulo_id BIGINT NOT NULL,
        documento_html NVARCHAR(MAX) NOT NULL,
        actualizado_en DATETIME2(0) NOT NULL
            CONSTRAINT DF_articulo_experiencia_actualizado_en
            DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT PK_articulo_experiencia
            PRIMARY KEY CLUSTERED (articulo_id),
        CONSTRAINT FK_articulo_experiencia_articulo
            FOREIGN KEY (articulo_id)
            REFERENCES [tm_feed].[articulo] (articulo_id)
            ON DELETE CASCADE,
        CONSTRAINT CK_articulo_experiencia_documento_html
            CHECK (
                LEN(documento_html) >= 100
                AND LEN(documento_html) <= 2000000
                AND documento_html LIKE N'<!DOCTYPE html%'
            )
    );
END
GO

CREATE OR ALTER PROCEDURE [tm_feed].[usp_feed_experiencia_guardar]
    @articulo_id BIGINT,
    @documento_html NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @documento_html IS NULL
       OR LEN(@documento_html) < 100
       OR LEN(@documento_html) > 2000000
       OR LOWER(LTRIM(@documento_html)) NOT LIKE N'<!doctype html%'
       OR LOWER(@documento_html) NOT LIKE N'%<html%'
        THROW 50031, 'El documento de experiencia HTML no es válido.', 1;

    IF NOT EXISTS (
        SELECT 1 FROM [tm_feed].[articulo] WHERE articulo_id = @articulo_id
    )
        THROW 50032, 'No se encontró el artículo del feed.', 1;

    BEGIN TRANSACTION;

    UPDATE [tm_feed].[articulo_experiencia]
    SET documento_html = @documento_html,
        actualizado_en = SYSUTCDATETIME()
    WHERE articulo_id = @articulo_id;

    IF @@ROWCOUNT = 0
        INSERT INTO [tm_feed].[articulo_experiencia]
            (articulo_id, documento_html)
        VALUES (@articulo_id, @documento_html);

    COMMIT TRANSACTION;

    SELECT @articulo_id AS articulo_id;
END
GO

CREATE OR ALTER PROCEDURE [tm_feed].[usp_feed_admin_experiencia_estado_listar]
AS
BEGIN
    SET NOCOUNT ON;

    SELECT a.articulo_id,
           CONVERT(BIT, CASE WHEN e.articulo_id IS NULL THEN 0 ELSE 1 END)
               AS tiene_experiencia
    FROM [tm_feed].[articulo] AS a
    LEFT JOIN [tm_feed].[articulo_experiencia] AS e
        ON e.articulo_id = a.articulo_id;
END
GO

CREATE OR ALTER PROCEDURE [tm_feed].[usp_feed_experiencia_publicada_obtener]
    @articulo_id BIGINT,
    @menu_codigo VARCHAR(50) = 'inicio'
AS
BEGIN
    SET NOCOUNT ON;

    SELECT e.documento_html, s.reglas_json
    FROM [tm_feed].[articulo_experiencia] AS e
    INNER JOIN [tm_feed].[articulo] AS a
        ON a.articulo_id = e.articulo_id
       AND a.estado = 1
    INNER JOIN [tm_feed].[articulo_menu] AS am
        ON am.articulo_id = a.articulo_id
    INNER JOIN [tm_feed].[menu_principal] AS m
        ON m.menu_id = am.menu_id
       AND m.codigo = @menu_codigo
       AND m.destino = 'feed'
       AND m.activo = 1
    LEFT JOIN [tm_feed].[articulo_segmentacion] AS s
        ON s.articulo_id = a.articulo_id
    WHERE a.articulo_id = @articulo_id;
END
GO

/* La tarjeta del Feed recibe solo una marca booleana; el HTML completo se
   entrega bajo demanda por usp_feed_experiencia_publicada_obtener. */
CREATE OR ALTER PROCEDURE [tm_feed].[usp_feed_candidatos_listar]
    @cursor_prioridad INT = NULL,
    @cursor_fecha DATETIME2(0) = NULL,
    @cursor_id BIGINT = NULL,
    @limite INT = 50,
    @menu_codigo VARCHAR(50) = 'inicio'
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @limite IS NULL OR @limite < 1 SET @limite = 50;
    IF @limite > 50 SET @limite = 50;

    CREATE TABLE #pagina
    (
        articulo_id BIGINT NOT NULL PRIMARY KEY,
        titulo NVARCHAR(200) NOT NULL,
        publicado_en DATETIME2(0) NOT NULL,
        prioridad INT NOT NULL
    );

    INSERT INTO #pagina (articulo_id, titulo, publicado_en, prioridad)
    SELECT TOP (@limite + 1)
           a.articulo_id, a.titulo, a.publicado_en, a.prioridad
    FROM [tm_feed].[articulo] AS a
    INNER JOIN [tm_feed].[menu_principal] AS m
        ON m.codigo = @menu_codigo
       AND m.destino = 'feed'
       AND m.activo = 1
    INNER JOIN [tm_feed].[articulo_menu] AS am
        ON am.articulo_id = a.articulo_id
       AND am.menu_id = m.menu_id
    WHERE a.estado = 1
      AND (
            @cursor_prioridad IS NULL
         OR a.prioridad > @cursor_prioridad
         OR (
                a.prioridad = @cursor_prioridad
            AND (
                    a.publicado_en < @cursor_fecha
                 OR (
                        a.publicado_en = @cursor_fecha
                    AND a.articulo_id < @cursor_id
                 )
            )
         )
      )
    ORDER BY a.prioridad ASC, a.publicado_en DESC, a.articulo_id DESC;

    SELECT p.articulo_id, p.titulo, p.publicado_en, p.prioridad,
           CONVERT(BIT, CASE WHEN e.articulo_id IS NULL THEN 0 ELSE 1 END)
               AS tiene_experiencia
    FROM #pagina AS p
    LEFT JOIN [tm_feed].[articulo_experiencia] AS e
        ON e.articulo_id = p.articulo_id
    ORDER BY p.prioridad ASC, p.publicado_en DESC, p.articulo_id DESC;

    SELECT b.articulo_id, b.bloque_id, b.orden, b.tipo, b.payload_json
    FROM [tm_feed].[articulo_bloque] AS b
    INNER JOIN #pagina AS p ON p.articulo_id = b.articulo_id
    ORDER BY b.articulo_id, b.orden;

    SELECT s.articulo_id, s.reglas_json
    FROM [tm_feed].[articulo_segmentacion] AS s
    INNER JOIN #pagina AS p ON p.articulo_id = s.articulo_id;
END
GO

PRINT N'008_feed_multimedia_experiencia.sql ejecutado correctamente.';
GO

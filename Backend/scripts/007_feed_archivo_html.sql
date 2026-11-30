/* Guarda el nombre del archivo HTML de origen de cada artículo.
   Ejecutar después de 006_feed_articulo_menu.sql en TheoriaM. */
USE [TheoriaM];
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

IF OBJECT_ID(N'tm_feed.articulo_archivo_html', N'U') IS NULL
BEGIN
    CREATE TABLE [tm_feed].[articulo_archivo_html]
    (
        articulo_id BIGINT NOT NULL,
        archivo_html NVARCHAR(255) NOT NULL,
        actualizado_en DATETIME2(0) NOT NULL
            CONSTRAINT DF_articulo_archivo_html_actualizado_en
            DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT PK_articulo_archivo_html
            PRIMARY KEY CLUSTERED (articulo_id),
        CONSTRAINT FK_articulo_archivo_html_articulo
            FOREIGN KEY (articulo_id)
            REFERENCES [tm_feed].[articulo] (articulo_id)
            ON DELETE CASCADE
    );
END
GO

CREATE OR ALTER PROCEDURE [tm_feed].[usp_feed_admin_archivo_html_listar]
AS
BEGIN
    SET NOCOUNT ON;

    SELECT articulo_id, archivo_html
    FROM [tm_feed].[articulo_archivo_html];
END
GO

CREATE OR ALTER PROCEDURE [tm_feed].[usp_feed_admin_archivo_html_guardar]
    @articulo_id BIGINT,
    @archivo_html NVARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF @archivo_html IS NOT NULL
       AND (
            LOWER(RIGHT(@archivo_html, 5)) <> N'.html'
            OR CHARINDEX(N'/', @archivo_html) > 0
            OR CHARINDEX(N'\', @archivo_html) > 0
       )
        THROW 50030, 'El nombre del archivo debe ser un nombre .html válido.', 1;

    IF @archivo_html IS NULL
        DELETE FROM [tm_feed].[articulo_archivo_html]
        WHERE articulo_id = @articulo_id;
    ELSE
    BEGIN
        UPDATE [tm_feed].[articulo_archivo_html]
        SET archivo_html = @archivo_html,
            actualizado_en = SYSUTCDATETIME()
        WHERE articulo_id = @articulo_id;

        IF @@ROWCOUNT = 0
            INSERT INTO [tm_feed].[articulo_archivo_html]
                (articulo_id, archivo_html)
            VALUES (@articulo_id, @archivo_html);
    END
END
GO

PRINT N'007_feed_archivo_html.sql ejecutado correctamente.';
GO

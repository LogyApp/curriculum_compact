import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const htmlTemplate = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>Hoja de Vida — LOG&amp;SER</title>
  <style>
    @page {
      size: A4;
      margin: 10mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 8.8pt;
      line-height: 1.4;
      -webkit-font-smoothing: antialiased;
    }

    .rdoc {
      width: 100%;
    }

    /* ENCABEZADO INSTITUCIONAL */
    .rdoc .doc-header-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 12px;
      border: 1px solid #cbd5e1;
    }
    .rdoc .doc-header-table td {
      border: 1px solid #cbd5e1;
      vertical-align: middle;
    }
    .rdoc .header-logo-cell {
      width: 24%;
      text-align: center;
      padding: 6px 10px;
      background: #ffffff;
    }
    .rdoc .logo-img {
      height: 48px;
      max-width: 160px;
      object-fit: contain;
      display: block;
      margin: 0 auto;
    }
    .rdoc .header-title-cell {
      width: 56%;
      background: #e6edf7;
      text-align: center;
      padding: 8px 12px;
    }
    .rdoc .doc-title {
      font-size: 11pt;
      font-weight: 800;
      color: #000b59;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      line-height: 1.2;
    }
    .rdoc .doc-subtitle {
      font-size: 8pt;
      font-weight: 700;
      color: #c2410c;
      margin-top: 2px;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    .rdoc .doc-subdetail {
      font-size: 7pt;
      color: #475569;
      font-weight: 600;
      margin-top: 1px;
      text-transform: uppercase;
      letter-spacing: 0.2px;
    }
    .rdoc .header-meta-cell {
      width: 20%;
      padding: 6px 8px;
      font-size: 7.8pt;
      text-align: center;
      background: #f8fafc;
      color: #1e293b;
      line-height: 1.35;
    }
    .rdoc .meta-code {
      font-weight: 800;
      color: #000b59;
      font-size: 8.5pt;
      min-height: 12px;
    }
    .rdoc .meta-ver {
      color: #334155;
      font-weight: 600;
    }
    .rdoc .meta-date {
      color: #64748b;
      font-size: 7.5pt;
    }

    /* CARD PERFIL ASPIRANTE */
    .rdoc .profile-card {
      display: table;
      width: 100%;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 8px 12px;
      margin-bottom: 11px;
      page-break-inside: avoid;
    }
    .rdoc .profile-photo-cell {
      display: table-cell;
      width: 82px;
      vertical-align: middle;
      padding-right: 12px;
    }
    .rdoc .profile-photo {
      width: 76px;
      height: 76px;
      border-radius: 8px;
      border: 1.5px solid #cbd5e1;
      object-fit: cover;
      display: block;
      background: #ffffff;
    }
    .rdoc .profile-info-cell {
      display: table-cell;
      vertical-align: middle;
    }
    .rdoc .asp-name {
      font-size: 13pt;
      font-weight: 800;
      color: #000b59;
      text-transform: uppercase;
      line-height: 1.2;
      margin-bottom: 3px;
    }
    .rdoc .asp-pills {
      margin-bottom: 4px;
      font-size: 8pt;
      color: #334155;
    }
    .rdoc .badge-id {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 4px;
      font-weight: 800;
      background: #fff0eb;
      color: #c2410c;
      border: 1px solid #fed7aa;
      margin-right: 6px;
      font-size: 8pt;
    }
    .rdoc .asp-meta-line {
      font-size: 8pt;
      color: #475569;
      line-height: 1.35;
    }
    .rdoc .asp-meta-line strong {
      color: #0f172a;
    }

    /* SECCIONES Y TÍTULOS */
    .rdoc .section-block {
      margin-bottom: 10px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .rdoc .section-title {
      font-size: 8.5pt;
      font-weight: 700;
      color: #000b59;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding-bottom: 3px;
      border-bottom: 1px solid #e2e8f0;
      margin-bottom: 6px;
    }
    .rdoc .section-title::before {
      content: '';
      display: inline-block;
      width: 4px;
      height: 11px;
      background: #f55400;
      border-radius: 2px;
      margin-right: 6px;
      vertical-align: -1px;
    }

    /* GRID DE DATOS (TABLA) */
    .rdoc .data-grid {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      overflow: hidden;
      font-size: 8pt;
    }
    .rdoc .data-grid td {
      padding: 4px 8px;
      border-bottom: 1px solid #f1f5f9;
      vertical-align: middle;
    }
    .rdoc .data-grid tr:last-child td {
      border-bottom: none;
    }
    .rdoc .data-grid tr:nth-child(even) td {
      background: #fafafa;
    }
    .rdoc .data-label {
      font-weight: 700;
      color: #64748b;
      border-right: 1px solid #f1f5f9;
      width: 20%;
      background: #f8fafc;
    }
    .rdoc .data-val {
      font-weight: 600;
      color: #0f172a;
      width: 30%;
    }

    /* LISTAS ENRIQUECIDAS (Educación, Experiencia, etc.) */
    .rdoc .rich-box {
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      background: #ffffff;
      padding: 6px 10px;
      font-size: 8pt;
    }
    .rdoc .rich-box .list-item {
      padding: 4px 6px 4px 8px;
      margin-bottom: 4px;
      border-left: 3px solid #f55400;
      background: #f8fafc;
      border-radius: 0 4px 4px 0;
      line-height: 1.35;
    }
    .rdoc .rich-box .list-item:last-child {
      margin-bottom: 0;
    }
    .rdoc .rich-box strong {
      color: #000b59;
    }
    .rdoc .rich-box .muted {
      color: #64748b;
    }
    .rdoc .rich-box .small {
      color: #94a3b8;
      font-style: italic;
    }

    /* COLUMNAS DOBLES */
    .rdoc .cols-2 {
      display: table;
      width: 100%;
      table-layout: fixed;
      margin-bottom: 10px;
    }
    .rdoc .col-item {
      display: table-cell;
      vertical-align: top;
      width: 50%;
    }
    .rdoc .col-item:first-child {
      padding-right: 6px;
    }
    .rdoc .col-item:last-child {
      padding-left: 6px;
    }

    /* FIRMA */
    .rdoc .sig-single {
      width: 52%;
      margin: 8px auto 0 auto;
      text-align: center;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .rdoc .sig-role {
      font-size: 7.5pt;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 3px;
    }
    .rdoc .sig-img-wrap {
      height: 72px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
      margin-bottom: 3px;
    }
    .rdoc .sig-img-wrap img {
      max-height: 68px;
      max-width: 220px;
      margin: 0 auto !important;
      object-fit: contain;
    }
    .rdoc .sig-line {
      border-top: 1.5px solid #000b59;
      margin-bottom: 4px;
    }
    .rdoc .sig-name {
      font-size: 8.5pt;
      font-weight: 700;
      color: #000b59;
      text-transform: uppercase;
    }
    .rdoc .sig-details {
      font-size: 7.2pt;
      color: #64748b;
      line-height: 1.3;
    }

    /* FOOTER */
    .rdoc .doc-footer {
      margin-top: 14px;
      text-align: center;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .rdoc .doc-footer .line {
      height: 2px;
      background: #f55400;
      border-radius: 1px;
      margin-bottom: 5px;
    }
    .rdoc .doc-footer .addr {
      color: #000b59;
      font-size: 7.2pt;
      line-height: 1.35;
      letter-spacing: 0.3px;
      font-weight: 600;
    }
    .rdoc .doc-footer .legal {
      color: #94a3b8;
      font-size: 6.6pt;
      margin-top: 1px;
    }
  </style>
</head>

<body>
<div class="rdoc">

  <!-- ENCABEZADO INSTITUCIONAL -->
  <table class="doc-header-table">
    <tr>
      <td class="header-logo-cell">
        <img src="{{LOGO_URL}}" alt="LOG&amp;SER" class="logo-img">
      </td>
      <td class="header-title-cell">
        <div class="doc-title">FORMATO HOJA DE VIDA</div>
        <div class="doc-subtitle">GESTIÓN DE TALENTO HUMANO</div>
        <div class="doc-subdetail">REGISTRO Y PERFIL DEL ASPIRANTE / COLABORADOR</div>
      </td>
      <td class="header-meta-cell">
        <div class="meta-code">{{CODIGO_FORMATO}}</div>
        <div class="meta-ver">Versión {{VERSION_FORMATO}}</div>
        <div class="meta-date">{{FECHA_VERSION}}</div>
      </td>
    </tr>
  </table>

  <!-- CARD PERFIL ASPIRANTE -->
  <div class="profile-card">
    <div class="profile-photo-cell">
      <img class="profile-photo" src="{{PHOTO_URL}}" alt="Foto de perfil">
    </div>
    <div class="profile-info-cell">
      <div class="asp-name">{{NOMBRE_COMPLETO}}</div>
      <div class="asp-pills">
        <span class="badge-id">{{TIPO_ID}} {{IDENTIFICACION}}</span>
        <span><strong>Residencia:</strong> {{CIUDAD_RESIDENCIA}}</span> &bull;
        <span><strong>Teléfono:</strong> {{TELEFONO}}</span>
      </div>
      <div class="asp-meta-line"><strong>Correo:</strong> {{CORREO}}</div>
      <div class="asp-meta-line"><strong>Dirección:</strong> {{DIRECCION}}</div>
    </div>
  </div>

  <!-- SECCIÓN 1: DATOS PERSONALES Y DOTACIÓN -->
  <div class="section-block">
    <div class="section-title">Datos Personales y Dotación</div>
    <table class="data-grid">
      <tr>
        <td class="data-label">Fecha Nacimiento</td>
        <td class="data-val">{{FECHA_NACIMIENTO}}</td>
        <td class="data-label">Lugar Nacimiento</td>
        <td class="data-val">{{LUGAR_NACIMIENTO}}</td>
      </tr>
      <tr>
        <td class="data-label">Fecha Expedición</td>
        <td class="data-val">{{FECHA_EXPEDICION}}</td>
        <td class="data-label">Estado Civil</td>
        <td class="data-val">{{ESTADO_CIVIL}}</td>
      </tr>
      <tr>
        <td class="data-label">Grupo Sanguíneo (RH)</td>
        <td class="data-val">{{RH}}</td>
        <td class="data-label">EPS</td>
        <td class="data-val">{{EPS}}</td>
      </tr>
      <tr>
        <td class="data-label">AFP (Pensión)</td>
        <td class="data-val">{{AFP}}</td>
        <td class="data-label">Tallas (Camisa / Pantalón / Calzado)</td>
        <td class="data-val">{{CAMISA_TALLA}} / {{TALLA_PANTALON}} / {{ZAPATOS_TALLA}}</td>
      </tr>
    </table>
  </div>

  <!-- SECCIÓN 2: CONTACTO DE EMERGENCIA -->
  <div class="section-block">
    <div class="section-title">Contacto de Emergencia</div>
    <table class="data-grid">
      <tr>
        <td class="data-label" style="width:25%">Contacto / Parentesco / Teléfono</td>
        <td class="data-val">{{CONTACTO_EMERGENCIA}}</td>
      </tr>
    </table>
  </div>

  <!-- SECCIÓN 3: FORMACIÓN ACADÉMICA -->
  <div class="section-block">
    <div class="section-title">Formación Académica</div>
    <div class="rich-box">
      {{EDUCACION_LIST}}
    </div>
  </div>

  <!-- SECCIÓN 4: EXPERIENCIA LABORAL -->
  <div class="section-block">
    <div class="section-title">Experiencia Laboral</div>
    <div class="rich-box">
      {{EXPERIENCIA_LIST}}
    </div>
  </div>

  <!-- SECCIÓN 5: FAMILIARES Y REFERENCIAS (2 Columnas) -->
  <div class="cols-2">
    <div class="col-item">
      <div class="section-block">
        <div class="section-title">Composición Familiar e Hijos</div>
        <div class="rich-box">
          {{FAMILIARES_LIST}}
        </div>
      </div>
    </div>
    <div class="col-item">
      <div class="section-block">
        <div class="section-title">Referencias</div>
        <div class="rich-box">
          {{REFERENCIAS_LIST}}
        </div>
      </div>
    </div>
  </div>

  <!-- SECCIÓN 6: METAS -->
  <div class="section-block">
    <div class="section-title">Metas Personales y Laborales</div>
    <div class="rich-box">
      {{METAS}}
    </div>
  </div>

  <!-- SECCIÓN 7: CUESTIONARIO DE SEGURIDAD -->
  <div class="section-block">
    <div class="section-title">Cuestionario de Seguridad y Cumplimiento</div>
    <table class="data-grid">
      <tr>
        <td class="data-label">¿Ha tenido llamados de atención?</td>
        <td class="data-val">{{SEG_LLAMADOS}} ({{SEG_DETALLE_LLAMADOS}})</td>
        <td class="data-label">¿Ha tenido accidentes laborales?</td>
        <td class="data-val">{{SEG_ACCIDENTE}} ({{SEG_DETALLE_ACCIDENTE}})</td>
      </tr>
      <tr>
        <td class="data-label">¿Enfermedades de importancia?</td>
        <td class="data-val">{{SEG_ENFERMEDAD}} ({{SEG_DETALLE_ENFERMEDAD}})</td>
        <td class="data-label">¿Consume bebidas alcohólicas?</td>
        <td class="data-val">{{SEG_ALCOHOL}} ({{SEG_FRECUENCIA}})</td>
      </tr>
      <tr>
        <td class="data-label">¿Familiares en la empresa?</td>
        <td class="data-val">{{SEG_FAMILIAR}} ({{SEG_DETALLE_FAMILIAR}})</td>
        <td class="data-label">¿Acepta prueba de polígrafo?</td>
        <td class="data-val">{{SEG_POLIGRAFO}}</td>
      </tr>
      <tr>
        <td class="data-label">Información falsa / Veracidad</td>
        <td class="data-val">{{SEG_INFO_FALSA}}</td>
        <td class="data-label">Fortalezas reportadas</td>
        <td class="data-val">{{SEG_FORTALEZAS}}</td>
      </tr>
      <tr>
        <td class="data-label">Aspectos por mejorar</td>
        <td class="data-val">{{SEG_MEJORAR}}</td>
        <td class="data-label">Resolución de problemas</td>
        <td class="data-val">{{SEG_RESOLUCION}}</td>
      </tr>
      <tr>
        <td class="data-label">Observaciones generales</td>
        <td class="data-val" colspan="3">{{SEG_OBSERVACIONES}}</td>
      </tr>
    </table>
  </div>

  <!-- FIRMA DIGITAL -->
  <div class="sig-single">
    <div class="sig-role">Firma del Aspirante / Colaborador</div>
    <div class="sig-img-wrap">
      <img src="{{FIRMA_URL}}" alt="Firma Digital">
    </div>
    <div class="sig-line"></div>
    <div class="sig-name">{{NOMBRE_COMPLETO}}</div>
    <div class="sig-details">{{TIPO_ID}} {{IDENTIFICACION}} &bull; Fecha: {{FECHA_GENERACION}}</div>
  </div>

  <!-- PIE DE PÁGINA INSTITUCIONAL -->
  <div class="doc-footer">
    <div class="line"></div>
    <div class="addr">DIAGONAL 74B No. 33° 51-55 — ANTIGUA TRANSVERSAL 39° No 70° 51-55 — LAURELES - MEDELLÍN</div>
    <div class="legal">Apoyo Logístico y Operativo S.A.S. &bull; Documento electrónico generado bajo la Ley 527 de 1999 &bull; Generado el {{FECHA_GENERACION}}</div>
  </div>

</div>
</body>
</html>`;

async function main() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || process.env.DBPORT || '3306'),
    user: process.env.DB_USER,
    password: process.env.DB_PASS || process.env.DB_PASSWORD,
    database: process.env.DATABASE || process.env.DB_NAME
  });

  try {
    console.log('🔍 Verificando si ya existe plantilla hoja_de_vida...');
    const [existing] = await pool.query(
      `SELECT id_plantilla, nombre_proceso, version_formato FROM Maestro_Plantillas WHERE nombre_proceso = 'hoja_de_vida'`
    );

    if (existing.length > 0) {
      console.log(`⚠️ Ya existe plantilla (ID: ${existing[0].id_plantilla}). Actualizando...`);
      await pool.query(
        `UPDATE Maestro_Plantillas SET
          version_formato = '2',
          version = 2,
          fecha_version = '2026-11-26',
          codigo_formato = NULL,
          id_config_doc = 30,
          tabla_datos = 'Dynamic_hv_aspirante',
          id_campo_fk = 'id_aspirante',
          bucket_carpeta = 'hojas_vida_logyser',
          requiere_firma_trabajador = 1,
          activo = 1,
          observaciones = 'Formato institucional Hoja de Vida - Logyser',
          contenido_html = ?,
          ultima_actualizacion = NOW()
        WHERE id_plantilla = ?`,
        [htmlTemplate, existing[0].id_plantilla]
      );
      console.log(`✅ Plantilla ID ${existing[0].id_plantilla} actualizada exitosamente a Versión 2.`);
    } else {
      console.log('📝 Insertando nuevo registro en Maestro_Plantillas...');
      const [insertResult] = await pool.query(
        `INSERT INTO Maestro_Plantillas (
          nombre_proceso,
          id_config_doc,
          observaciones,
          codigo_formato,
          version_formato,
          fecha_version,
          tabla_datos,
          id_campo_fk,
          bucket_carpeta,
          requiere_firma_trabajador,
          activo,
          version,
          contenido_html,
          ultima_actualizacion
        ) VALUES (
          'hoja_de_vida',
          30,
          'Formato institucional Hoja de Vida - Logyser',
          NULL,
          '2',
          '2026-11-26',
          'Dynamic_hv_aspirante',
          'id_aspirante',
          'hojas_vida_logyser',
          1,
          1,
          2,
          ?,
          NOW()
        )`,
        [htmlTemplate]
      );
      console.log(`✅ Nuevo registro insertado con ID: ${insertResult.insertId}`);
    }

    const [check] = await pool.query(
      `SELECT id_plantilla, nombre_proceso, version_formato, fecha_version, codigo_formato, activo, LENGTH(contenido_html) as html_len FROM Maestro_Plantillas WHERE nombre_proceso = 'hoja_de_vida'`
    );
    console.log('Resultado en BD:', check[0]);
  } catch (err) {
    console.error('❌ Error registrando plantilla:', err);
  } finally {
    await pool.end();
  }
}

main();

import fs from "fs/promises";
import path from "path";
import puppeteer from "puppeteer";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ==========================================
//  CONFIGURACIÓN
// ==========================================

// IMPORTANTE: Usar TEMPLATE_PATH constante, no hardcodear
const TEMPLATE_PATH = path.join(__dirname, "templates", "cv_template.html");
const ALT_TEMPLATE_PATH = path.join(__dirname, "templates", "hoja-vida-template.html");

// ==========================================
//  FUNCIONES AUXILIARES
// ==========================================

function replacePlaceholders(html, data) {
  let rendered = html;
  Object.entries(data).forEach(([k, v]) => {
    const re = new RegExp(`{{\\s*${k}\\s*}}`, "g");
    rendered = rendered.replace(re, v != null ? String(v) : "");
  });
  return rendered;
}

async function renderHtmlFromTemplate(templatePathOrHtml, data) {
  let html = templatePathOrHtml;
  if (!templatePathOrHtml.includes("<html") && !templatePathOrHtml.includes("<style>")) {
    html = await fs.readFile(templatePathOrHtml, "utf8");
  }
  return replacePlaceholders(html, data);
}

async function htmlToPdfBuffer(html) {
  console.log("🚀 Iniciando Puppeteer...");
  const browser = await puppeteer.launch({
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
      "--no-zygote"
    ],
    headless: "new"  // Usar nuevo headless mode
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: {
        top: "12mm",
        bottom: "12mm",
        left: "12mm",
        right: "12mm"
      }
    });

    return pdfBuffer;
  } finally {
    await browser.close();
    console.log("✅ Puppeteer cerrado");
  }
}

export async function generateAndUploadPdf({
  identificacion,
  dataObjects = {},
  idHv,
  bucket,
  bucketName,
  deleteOldFiles = true,
  pool = null
}) {
  console.log(`📄 [PDF Generator] Iniciando para: ${identificacion}, ID_HV: ${idHv || 'no proporcionado'}`);

  try {
    // ========== VALIDACIONES ==========
    if (!bucket) {
      throw new Error("❌ 'bucket' es requerido. Pásalo desde server.js");
    }

    if (!bucketName) {
      throw new Error("❌ 'bucketName' es requerido. Pásalo desde server.js");
    }

    if (!idHv) {
      throw new Error("❌ 'idHv' es requerido para generar el nombre del archivo en el formato {identificación}.HV.{id}");
    }

    console.log(`🏢 Bucket recibido: ${bucketName}`);

    // ========== LIMPIAR ARCHIVOS ANTIGUOS ==========
    if (deleteOldFiles) {
      try {
        console.log(`🧹 Buscando PDFs antiguos para: ${identificacion}`);

        // NUEVO: Buscar archivos con el prefijo ${identificacion}/
        const [files] = await bucket.getFiles({ prefix: `${identificacion}/` });

        // Filtrar archivos que coincidan con el patrón
        const pattern = new RegExp(`^${identificacion}/${identificacion}\\.HV\\..*\\.pdf$`);
        const oldPdfFiles = files.filter(file => pattern.test(file.name));

        if (oldPdfFiles.length > 0) {
          console.log(`📁 Encontrados ${oldPdfFiles.length} PDFs antiguos con el patrón ${identificacion}.HV.*.pdf`);

          // Eliminar en paralelo
          await Promise.all(
            oldPdfFiles.map(file => {
              console.log(`   🗑️ Eliminando: ${file.name}`);
              return file.delete();
            })
          );

          console.log(`✅ PDFs antiguos eliminados exitosamente`);
        } else {
          console.log(`📁 No se encontraron PDFs antiguos con el patrón especificado`);
        }
      } catch (cleanupError) {
        console.warn(`⚠️ Error limpiando archivos antiguos: ${cleanupError.message}`);
        // NO lanzar error, continuar con la generación del nuevo PDF
      }
    }

    // ========== 1. OBTENER PLANTILLA (DINÁMICA DESDE Maestro_Plantillas O FALLBACK LOCAL) ==========
    let templateHtml = null;
    let templateMeta = {
      codigo_formato: "",
      version_formato: "2",
      fecha_version: "26/11/2026"
    };

    if (pool) {
      try {
        console.log(`🔍 [PDF Generator] Consultando plantilla en Maestro_Plantillas...`);
        const [tplRows] = await pool.query(
          `SELECT contenido_html, codigo_formato, version_formato, fecha_version
           FROM Maestro_Plantillas
           WHERE nombre_proceso = 'hoja_de_vida' AND activo = 1
           ORDER BY id_plantilla DESC LIMIT 1`
        );
        if (tplRows && tplRows.length > 0 && tplRows[0].contenido_html) {
          templateHtml = tplRows[0].contenido_html;
          templateMeta.codigo_formato = tplRows[0].codigo_formato || "";
          templateMeta.version_formato = tplRows[0].version_formato || "2";
          if (tplRows[0].fecha_version) {
            const f = new Date(tplRows[0].fecha_version);
            templateMeta.fecha_version = !isNaN(f.getTime())
              ? f.toLocaleDateString("es-CO", { timeZone: "UTC" })
              : String(tplRows[0].fecha_version);
          }
          console.log(`📋 [Plantilla Dinámica] Cargada desde Maestro_Plantillas (v${templateMeta.version_formato})`);
        } else {
          console.log(`ℹ️ [PDF Generator] No se encontró plantilla activa en Maestro_Plantillas para 'hoja_de_vida'.`);
        }
      } catch (dbErr) {
        console.warn(`⚠️ Error consultando Maestro_Plantillas: ${dbErr.message}. Se usará plantilla local.`);
      }
    }

    if (!templateHtml) {
      let templatePath = null;
      if (await fileExists(TEMPLATE_PATH)) {
        templatePath = TEMPLATE_PATH;
        console.log(`📋 Plantilla fallback encontrada: cv_template.html`);
      } else if (await fileExists(ALT_TEMPLATE_PATH)) {
        templatePath = ALT_TEMPLATE_PATH;
        console.log(`📋 Plantilla fallback alternativa encontrada: hoja-vida-template.html`);
      } else {
        throw new Error(`❌ No se encontró ninguna plantilla. Buscada en BD y en:
          1. ${TEMPLATE_PATH}
          2. ${ALT_TEMPLATE_PATH}`);
      }
      templateHtml = await fs.readFile(templatePath, "utf8");
    }

    // ========== PREPARAR DATOS ==========
    // Asegurar LOGO_URL
    if (!dataObjects.LOGO_URL) {
      dataObjects.LOGO_URL = "https://storage.googleapis.com/logyser-recibo-public/logo.png";
    }
    dataObjects.logo_src = dataObjects.LOGO_URL;

    // Metadatos de formato (de Maestro_Plantillas o defaults)
    dataObjects.CODIGO_FORMATO = dataObjects.CODIGO_FORMATO || templateMeta.codigo_formato || "";
    dataObjects.codigo_formato = dataObjects.CODIGO_FORMATO;
    dataObjects.VERSION_FORMATO = dataObjects.VERSION_FORMATO || templateMeta.version_formato || "2";
    dataObjects.version_formato = dataObjects.VERSION_FORMATO;
    dataObjects.FECHA_VERSION = dataObjects.FECHA_VERSION || templateMeta.fecha_version || "26/11/2026";
    dataObjects.fecha_formato = dataObjects.FECHA_VERSION;

    // ========== RENDERIZAR HTML ==========
    console.log(`🔄 Renderizando plantilla...`);
    const html = replacePlaceholders(templateHtml, dataObjects);
    console.log(`✅ Plantilla renderizada`);

    // ========== GENERAR PDF ==========
    console.log("🖨️ Generando PDF...");
    const pdfBuffer = await htmlToPdfBuffer(html);
    console.log(`✅ PDF generado: ${pdfBuffer.length} bytes`);

    // ========== NOMBRE DEL ARCHIVO (NUEVO FORMATO) ==========
    // Formato: {identificación}.HV.{id en la base de datos}.pdf
    const destName = `${identificacion}/${identificacion}.HV.${idHv}.pdf`;
    console.log(`📤 Subiendo a GCS con nuevo formato: ${destName}`);

    // ========== SUBIR A GCS ==========
    const file = bucket.file(destName);

    await file.save(pdfBuffer, {
      contentType: "application/pdf",
      metadata: {
        cacheControl: 'no-cache, no-store, max-age=0, must-revalidate',
        contentDisposition: `inline; filename="HV_${identificacion}.pdf"`
      },
      resumable: false
    });

    console.log(`✅ PDF subido exitosamente: ${destName}`);

    // ========== HACER PÚBLICO ==========
    try {
      await file.makePublic();
      console.log(`🌍 Archivo hecho público`);
    } catch (publicError) {
      console.warn(`⚠️ No se pudo hacer público: ${publicError.message}`);
      // No crítico
    }

    // ========== GENERAR URL PÚBLICA ==========
    const publicUrl = `https://storage.googleapis.com/${bucketName}/${destName}`;

    console.log(`🔗 URL pública generada: ${publicUrl}`);

    // ========== INTENTAR SIGNED URL ==========
    let signedUrl = null;
    try {
      const expiresMs = parseInt(
        process.env.SIGNED_URL_EXPIRES_MS ||
        String(7 * 24 * 60 * 60 * 1000), // 7 días
        10
      );

      const expiresAt = Date.now() + expiresMs;
      const [url] = await file.getSignedUrl({
        action: "read",
        expires: expiresAt,
        version: 'v4'
      });

      signedUrl = url;
      console.log(`🔐 Signed URL generada`);
    } catch (signedError) {
      console.warn(`⚠️ Signed URL falló: ${signedError.message}`);
    }

    // ========== RETORNAR RESULTADO ==========
    return {
      destName,
      publicUrl,      // URL pública (SIEMPRE funciona)
      signedUrl,      // Signed URL (opcional)
      size: pdfBuffer.length,
      timestamp: Date.now(),
      idHv            // Devolvemos el ID para referencia
    };

  } catch (error) {
    console.error(`❌ [PDF Generator] Error para ${identificacion}:`, error.message);
    console.error("📋 Stack trace:", error.stack);
    throw error;
  }
}

// ==========================================
//  FUNCIONES AUXILIARES ADICIONALES
// ==========================================

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

// Función para debug: verificar plantillas disponibles
export async function checkTemplates() {
  const templates = [
    { name: "cv_template.html", path: TEMPLATE_PATH },
    { name: "hoja-vida-template.html", path: ALT_TEMPLATE_PATH }
  ];

  const results = [];

  for (const template of templates) {
    const exists = await fileExists(template.path);
    results.push({
      name: template.name,
      path: template.path,
      exists,
      size: exists ? (await fs.stat(template.path)).size : 0
    });
  }

  return results;
}

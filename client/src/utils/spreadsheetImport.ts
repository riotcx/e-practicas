/**
 * Parser liviano de planillas en navegador sin dependencias externas.
 * Soporta CSV / TSV (delimitador ';', ',' o '\t' con comillas RFC-4180)
 * y Excel moderno (.xlsx) mediante descompresión ZIP nativa (DecompressionStream) + DOMParser XML.
 */

export interface ParsedSpreadsheet {
  headers: string[];
  rows: string[][];
  format: "csv" | "xlsx";
}

function parseDelimitedText(text: string): ParsedSpreadsheet {
  const clean = text.replace(/^\uFEFF/, "");
  const firstLineEnd = clean.indexOf("\n");
  const sampleLine = firstLineEnd >= 0 ? clean.slice(0, firstLineEnd) : clean;
  const semiCount = (sampleLine.match(/;/g) || []).length;
  const commaCount = (sampleLine.match(/,/g) || []).length;
  const tabCount = (sampleLine.match(/\t/g) || []).length;
  const delim =
    tabCount > semiCount && tabCount > commaCount
      ? "\t"
      : semiCount >= commaCount
      ? ";"
      : ",";

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field.trim());
    if (row.some((c) => c !== "")) rows.push(row);
  }

  return {
    headers: rows[0] || [],
    rows: rows.slice(1),
    format: "csv",
  };
}

function colRefToIndex(ref: string): number {
  const letters = ref.replace(/[0-9]/g, "").toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, col - 1);
}

async function inflateRawBytes(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("Este navegador no soporta descompresión nativa para archivos .xlsx. Exporta como CSV.");
  }
  const ds = new DecompressionStream("deflate-raw");
  const writer = ds.writable.getWriter();
  const payload = new Uint8Array(compressed.byteLength);
  payload.set(compressed);
  writer.write(payload);
  writer.close();
  const ab = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(ab);
}

async function extractZipEntries(buffer: ArrayBuffer): Promise<Map<string, Uint8Array>> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder("utf-8");

  // Localizar End of Central Directory (firma 0x06054b50)
  let eocdOffset = -1;
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error("Archivo .xlsx inválido (sin cabecera ZIP).");
  }

  const cdEntries = view.getUint16(eocdOffset + 10, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);
  const result = new Map<string, Uint8Array>();

  for (let i = 0; i < cdEntries; i++) {
    if (view.getUint32(cdOffset, true) !== 0x02014b50) break;
    const method = view.getUint16(cdOffset + 10, true);
    const compSize = view.getUint32(cdOffset + 20, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localHeaderOffset = view.getUint32(cdOffset + 42, true);

    const name = decoder.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
    cdOffset += 46 + nameLen + extraLen + commentLen;

    // Solo descomprimir los XML necesarios para leer los datos de la hoja
    if (
      name === "xl/sharedStrings.xml" ||
      name === "xl/worksheets/sheet1.xml" ||
      name.startsWith("xl/worksheets/sheet")
    ) {
      const localNameLen = view.getUint16(localHeaderOffset + 26, true);
      const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const slice = bytes.subarray(dataStart, dataStart + compSize);
      if (method === 0) {
        result.set(name, slice);
      } else if (method === 8) {
        result.set(name, await inflateRawBytes(slice));
      }
    }
  }

  return result;
}

async function parseXlsxFile(file: File): Promise<ParsedSpreadsheet> {
  const buffer = await file.arrayBuffer();
  const entries = await extractZipEntries(buffer);
  const decoder = new TextDecoder("utf-8");
  const parser = new DOMParser();

  const sharedStrings: string[] = [];
  const ssBytes = entries.get("xl/sharedStrings.xml");
  if (ssBytes) {
    const ssDoc = parser.parseFromString(decoder.decode(ssBytes), "application/xml");
    const siNodes = ssDoc.getElementsByTagName("si");
    for (let i = 0; i < siNodes.length; i++) {
      const tNodes = siNodes[i].getElementsByTagName("t");
      let text = "";
      for (let j = 0; j < tNodes.length; j++) {
        text += tNodes[j].textContent || "";
      }
      sharedStrings.push(text);
    }
  }

  const sheetBytes =
    entries.get("xl/worksheets/sheet1.xml") ||
    Array.from(entries.entries()).find(([k]) => k.startsWith("xl/worksheets/sheet"))?.[1];

  if (!sheetBytes) {
    throw new Error("No se encontró ninguna hoja de datos dentro del archivo .xlsx.");
  }

  const sheetDoc = parser.parseFromString(decoder.decode(sheetBytes), "application/xml");
  const rowNodes = sheetDoc.getElementsByTagName("row");
  const allRows: string[][] = [];

  for (let i = 0; i < rowNodes.length; i++) {
    const cells = rowNodes[i].getElementsByTagName("c");
    const rowArr: string[] = [];
    for (let j = 0; j < cells.length; j++) {
      const cell = cells[j];
      const ref = cell.getAttribute("r") || "";
      const colIdx = ref ? colRefToIndex(ref) : j;
      const type = cell.getAttribute("t") || "";
      let val = "";

      if (type === "s") {
        const vNode = cell.getElementsByTagName("v")[0];
        const idx = vNode ? Number(vNode.textContent) : -1;
        val = idx >= 0 && idx < sharedStrings.length ? sharedStrings[idx] : "";
      } else if (type === "inlineStr") {
        const tNodes = cell.getElementsByTagName("t");
        for (let k = 0; k < tNodes.length; k++) val += tNodes[k].textContent || "";
      } else {
        const vNode = cell.getElementsByTagName("v")[0];
        val = vNode?.textContent || "";
      }

      rowArr[colIdx] = val.trim();
    }
    for (let k = 0; k < rowArr.length; k++) {
      if (rowArr[k] === undefined) rowArr[k] = "";
    }
    if (rowArr.some((c) => c !== "")) {
      allRows.push(rowArr);
    }
  }

  // Detectar fila de encabezados (algunos Excel de Precios tienen encabezados en fila 2)
  let headerRowIdx = 0;
  for (let i = 0; i < Math.min(allRows.length, 4); i++) {
    const joined = allRows[i].join(" ").toLowerCase();
    if (/sellersku|sku ml|sku hijo|shopsku|pricefalabella/.test(joined)) {
      headerRowIdx = i;
      break;
    }
  }

  return {
    headers: allRows[headerRowIdx] || [],
    rows: allRows.slice(headerRowIdx + 1),
    format: "xlsx",
  };
}

export async function parseSpreadsheetFile(file: File): Promise<ParsedSpreadsheet> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".xlsx")) {
    return parseXlsxFile(file);
  }
  const text = await file.text();
  return parseDelimitedText(text);
}

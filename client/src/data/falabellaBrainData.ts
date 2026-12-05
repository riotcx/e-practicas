export type FalabellaStoreId = "abizi" | "crazy" | "ofertas";
export type FalabellaBrandId =
  | "all"
  | "iberia_15"
  | "ripholia_15"
  | "ripholia_35"
  | "lady_genny"
  | "albalux"
  | "otros";

export interface SourceColumnSpec {
  colLetter: string;
  header: string;
  dataType: string;
  ruleOrMapping: string;
  sampleValue: string;
}

export interface SourceSchemaDetail {
  role: FalabellaMasterSource["role"];
  purposeSummary: string;
  connectionToStockAndPrices: string;
  columns: SourceColumnSpec[];
  sampleSheetRows: Array<Record<string, string>>;
}

export const MASTER_SOURCE_SCHEMAS: Record<FalabellaMasterSource["role"], SourceSchemaDetail> = {
  Responsables: {
    role: "Responsables",
    purposeSummary:
      "Define la asignación oficial por practicante, el agrupador SKU Padre, cada variante SKU Hijo, sus medidas logísticas y el estado declarado por tienda.",
    connectionToStockAndPrices:
      "Cruza por 'SKU HIJO/VENDEDOR' con el Excel de Precios ('SKU ML') y con 'SellerSku' de ProductStock y SellerPriceTemplate.",
    columns: [
      { colLetter: "A", header: "SKU PADRE", dataType: "Texto", ruleOrMapping: "Agrupa las variantes (6 a 15 tallas) en una planilla individual FB-<PADRE>.xlsx", sampleValue: "10-NEG-100-AZUETN-80-1" },
      { colLetter: "B", header: "SKU HIJO/VENDEDOR", dataType: "Texto exacto", ruleOrMapping: "Va a columna J 'SKU del vendedor' en Seller Center (respetar espacios internos)", sampleValue: "10-NEG-34 - 100-AZUETN-34 - 80-1-TER-34" },
      { colLetter: "C", header: "Descripcion", dataType: "Texto", ruleOrMapping: "Base para construir Nombre y Contenido del paquete (3 pares de alpargatas)", sampleValue: "Tripack Alpargatas Lona Negra + Étnico Azul + Terracota T34" },
      { colLetter: "D:G", header: "Alto · Ancho · Profundidad · Peso", dataType: "Decimal", ruleOrMapping: "Ancho→AK (Ancho paq.), Alto→AL (Largo paq.), Profundidad→AM (Alto paq.), Peso→AN", sampleValue: "30 × 11,3 × 25,1 cm · 0,96 kg" },
      { colLetter: "H", header: "Talla", dataType: "Texto", ruleOrMapping: "Va a columna I 'Size' como texto ('34'..'44' o 'XS'..'2XL')", sampleValue: "34" },
      { colLetter: "I", header: "RESPONSABLES", dataType: "Lista validada", ruleOrMapping: "Define el practicante asignado (Brandon: 584 filas en Iberia, 755 en Ripholia 35)", sampleValue: "Brandon" },
      { colLetter: "J", header: "ESTADO", dataType: "Desplegable", ruleOrMapping: "Validación con espacio final: 'En Espera' | 'Plantilla Creada '", sampleValue: "Plantilla Creada " },
      { colLetter: "K:M", header: "Crazy · Abizi · Ofertas", dataType: "Desplegable", ruleOrMapping: "K y L validan 'Subida ' (con espacio); M valida 'Subida' (sin espacio)", sampleValue: "Subida " },
    ],
    sampleSheetRows: [
      { Fila: "117", "SKU PADRE": "10-NEG-100-AZUETN-80-1", "SKU HIJO/VENDEDOR": "10-NEG-34 - 100-AZUETN-34 - 80-1-TER-34", Talla: "34", Medidas: "30×11.3×25.1 · 0.96kg", RESPONSABLES: "Brandon", ESTADO: "Plantilla Creada ", Abizi: "Subida ", Crazy: "Subida ", Ofertas: "Subida" },
      { Fila: "350", "SKU PADRE": "10-NEG-110-JAC-65-CAF", "SKU HIJO/VENDEDOR": "10-NEG-34 - 110-JAC-34 - 65-CAF-34", Talla: "34", Medidas: "30×11.3×25.1 · 0.96kg", RESPONSABLES: "Brandon", ESTADO: "Plantilla Creada ", Abizi: "Subida ", Crazy: "Subida ", Ofertas: "Subida" },
      { Fila: "410", "SKU PADRE": "10-NEG-15-ROJ", "SKU HIJO/VENDEDOR": "10-NEG-34 - 15-ROJ-34", Talla: "34", Medidas: "30×11.3×16.8 · 0.64kg", RESPONSABLES: "Brandon", ESTADO: "En Espera", Abizi: "En Espera", Crazy: "En Espera", Ofertas: "En Espera" },
      { Fila: "550", "SKU PADRE": "10-NEG-20-MEZ", "SKU HIJO/VENDEDOR": "10-NEG-34 - 20-MEZ-34", Talla: "34", Medidas: "30×11.3×16.8 · 0.64kg", RESPONSABLES: "Brandon", ESTADO: "En Espera", Abizi: "En Espera", Crazy: "En Espera", Ofertas: "En Espera" },
      { Fila: "847", "SKU PADRE": "10-NEG-30-CRU-5-AZU", "SKU HIJO/VENDEDOR": "10-NEG-39 - 30-CRU-39 - 5-AZU-39", Talla: "39", Medidas: "30×12.7×28.3 · 1.02kg", RESPONSABLES: "Brandon", ESTADO: "Plantilla Creada ", Abizi: "Subida ", Crazy: "Subida ", Ofertas: "Subida" },
    ],
  },
  Precios: {
    role: "Precios",
    purposeSummary:
      "Fuente maestra financiera que determina el Precio Normal ('Precio Final Redondeo') por variante/talla y la regla de descuento de campaña (10% o 15% con Regla del 90).",
    connectionToStockAndPrices:
      "Alimenta la columna N ('PriceFalabella') al crear productos y es la verdad oficial contra la que se audita el 'SellerPriceTemplate' en el panel de Actualización de Precios.",
    columns: [
      { colLetter: "A", header: "SKU ML / SKU Hijo", dataType: "Texto exacto", ruleOrMapping: "Clave única de cruce con 'SKU HIJO/VENDEDOR' de Responsables", sampleValue: "10-NEG-34 - 100-AZUETN-34 - 80-1-TER-34" },
      { colLetter: "B", header: "Descripción / Familia", dataType: "Texto", ruleOrMapping: "Identifica la combinación y talla para validar consistencia", sampleValue: "Tripack Negra + Étnico Azul + Terracota T34" },
      { colLetter: "C", header: "Talla", dataType: "Número / Texto", ruleOrMapping: "En 23 modelos de Iberia el precio normal cambia según la talla (34–40 vs 41–44)", sampleValue: "34" },
      { colLetter: "D", header: "Precio Final Redondeo", dataType: "Entero CLP", ruleOrMapping: "Manda como 'PriceFalabella' normal ($27.390 a $29.690 en Iberia; $49.490/$49.990 en Ripholia 35)", sampleValue: "$27.790" },
      { colLetter: "E", header: "% Descuento Campaña", dataType: "Porcentaje", ruleOrMapping: "10% en Precio 15 · 15% en Precio 35", sampleValue: "10% / 15%" },
      { colLetter: "F", header: "Precio Oferta (Regla del 90)", dataType: "Entero terminado en 90", ruleOrMapping: "ceil(Normal × (1 - dcto)) subido siempre al siguiente número terminado en 90", sampleValue: "$25.090 / $42.590" },
    ],
    sampleSheetRows: [
      { "SKU ML": "10-NEG-34 - 100-AZUETN-34 - 80-1-TER-34", Marca: "Iberia 15", Talla: "34", "Precio Final Redondeo": "$27.790", "Dcto Campaña": "10%", "Oferta Regla 90": "$25.090", "Criterio Vigente": "Piloto subido con precio normal ($27.790)" },
      { "SKU ML": "10-NEG-42 - 30-CRU-42 - 5-AZU-42", Marca: "Iberia 15", Talla: "42", "Precio Final Redondeo": "$29.090", "Dcto Campaña": "10%", "Oferta Regla 90": "$26.190", "Criterio Vigente": "Precio diferenciado por talla grande ($29.090)" },
      { "SKU ML": "RIP-200-3-M", Marca: "Ripholia 15", Talla: "M", "Precio Final Redondeo": "$32.990", "Dcto Campaña": "10%", "Oferta Regla 90": "$29.690", "Criterio Vigente": "Conciliado en Abizi, Crazy y Ofertas" },
      { "SKU ML": "RIP-200-5-L", Marca: "Ripholia 35", Talla: "L", "Precio Final Redondeo": "$49.490", "Dcto Campaña": "15%", "Oferta Regla 90": "$42.090", "Criterio Vigente": "49.490 × 0,85 = 42.066,5 → $42.090 OK" },
      { "SKU ML": "RIP-TUL-101-M", Marca: "Ripholia 35", Talla: "M", "Precio Final Redondeo": "$49.990", "Dcto Campaña": "15%", "Oferta Regla 90": "$42.590", "Criterio Vigente": "En Responsables figura $42.490 (119 variantes Tulipán)" },
    ],
  },
  "URL Fotos": {
    role: "URL Fotos",
    purposeSummary:
      "Repositorio de enlaces públicos (ofertasimperdibles.cl / Hostinger CDN) que alimenta las últimas columnas de las planillas individuales y masivas.",
    connectionToStockAndPrices:
      "Sin URL JPG 1 válida el modelo no entra al masivo (ej. los 4 packs de 44 SKU de Brandon). Si el CDN limita ráfagas durante la carga, Seller Center reporta 'Media upload failed (400)'.",
    columns: [
      { colLetter: "A", header: "SKU Base / Código Modelo", dataType: "Texto", ruleOrMapping: "Cruza exactamente con 'SKU PADRE' (quitando prefijo L- en lotes duplicados 35)", sampleValue: "10-NEG-100-AZUETN-80-1" },
      { colLetter: "B", header: "Responsable Fotos", dataType: "Texto", ruleOrMapping: "Autor del activo gráfico (puede ser distinto del responsable de la planilla)", sampleValue: "Felipe Ruiz / Cesar Ortiz" },
      { colLetter: "C", header: "URL JPG 1 → Imagen principal (AQ)", dataType: "URL HTTPS", ruleOrMapping: "JPEG 1080×1080 RGB obligatoria. Recortar espacios exteriores y limpiar hipervínculos viejos", sampleValue: "https://ofertasimperdibles.cl/wp-content/uploads/2026/10/10-NEG-100-AZUETN-80-1.jpg" },
      { colLetter: "D:E", header: "URL JPG 2–3 → Imagen2 / Imagen3 (AR:AS)", dataType: "URL HTTPS", ruleOrMapping: "Vistas secundarias (3 URLs en Ripholia; vacío en tripacks Iberia de 1 foto)", sampleValue: "—" },
      { colLetter: "F", header: "Guía de Tallas → SizeChartUrl (AP)", dataType: "URL HTTPS", ruleOrMapping: "Va exclusivamente en columna AP 'SizeChartUrl'; nunca reemplaza la foto de producto", sampleValue: "https://ofertasimperdibles.cl/wp-content/uploads/2026/10/TABLA-MEDIDAS-UNIVERSAL.jpg" },
    ],
    sampleSheetRows: [
      { "SKU Base": "10-NEG-100-AZUETN-80-1", Formato: "JPEG 1080×1080 RGB (97 KB)", "URL JPG 1 (AQ)": "https://ofertasimperdibles.cl/.../10-NEG-100-AZUETN-80-1.jpg", "SizeChartUrl (AP)": "TABLA-MEDIDAS-UNIVERSAL.jpg", "Estado HTTP": "200 OK (hcdn)" },
      { "SKU Base": "10-NEG-110-JAC-30-CRU", Formato: "JPEG 1080×1080 RGB (79 KB)", "URL JPG 1 (AQ)": "https://ofertasimperdibles.cl/.../10-NEG-110-JAC-30-CRU.jpg", "SizeChartUrl (AP)": "TABLA-MEDIDAS-UNIVERSAL.jpg", "Estado HTTP": "200 OK (hcdn)" },
      { "SKU Base": "10-NEG-15-ROJ", Formato: "Pendiente (9 SKU)", "URL JPG 1 (AQ)": "— (Vacío en maestro)", "SizeChartUrl (AP)": "TABLA-MEDIDAS-UNIVERSAL.jpg", "Estado HTTP": "Bloquea subida (Filas 410–418)" },
      { "SKU Base": "10-NEG-20-MEZ", Formato: "Pendiente (11 SKU)", "URL JPG 1 (AQ)": "— (Vacío en maestro)", "SizeChartUrl (AP)": "TABLA-MEDIDAS-UNIVERSAL.jpg", "Estado HTTP": "Bloquea subida (Filas 550–560)" },
      { "SKU Base": "10-NEG-30-CRU", Formato: "Pendiente (15 SKU)", "URL JPG 1 (AQ)": "— (Vacío en maestro)", "SizeChartUrl (AP)": "TABLA-MEDIDAS-UNIVERSAL.jpg", "Estado HTTP": "Bloquea subida (Filas 810–824)" },
    ],
  },
  ProductStock: {
    role: "ProductStock",
    purposeSummary:
      "Exportación oficial por tienda (Abizi, Crazy Family y Ofertas Imperdibles) que certifica qué SKUs están realmente creados en el catálogo, su ShopSku y su stock disponible.",
    connectionToStockAndPrices:
      "Es la fuente #1 del panel operativo: demuestra que los 540 SKU de Brandon ya existen en las 3 tiendas y detecta los bloques de 20 filas con Stock 0 o sin ShopSku.",
    columns: [
      { colLetter: "A", header: "SellerSku", dataType: "Texto", ruleOrMapping: "Cruza con 'SKU HIJO/VENDEDOR' de Responsables (o alias -2XL/-2XS en Precio 15)", sampleValue: "10-NEG-34 - 100-AZUETN-34 - 80-1-TER-34" },
      { colLetter: "B", header: "ShopSku", dataType: "ID Falabella", ruleOrMapping: "ÚNICO POR TIENDA (Abizi ≠ Crazy ≠ Ofertas). Si está vacío, el SKU sigue en cola de creación", sampleValue: "160177044 (Abizi) · 160506110 (Crazy)" },
      { colLetter: "C", header: "QuantityFalabella", dataType: "Entero", ruleOrMapping: "Stock disponible en esa tienda (50 estándar; detectar bloques en 0 o vacíos)", sampleValue: "50" },
      { colLetter: "D", header: "Name", dataType: "Texto", ruleOrMapping: "Nombre comercial publicado en la ficha de Falabella", sampleValue: "Tripack Alpargatas Iberia de Lona Negra, Étnico Azul y Terracota" },
    ],
    sampleSheetRows: [
      { Tienda: "ABIZI (12:12)", SellerSku: "10-NEG-34 - 100-AZUETN-34 - 80-1-TER-34", ShopSku: "160177044", QuantityFalabella: "50", Name: "Tripack Alpargatas Iberia de Lona Negra, Étnico Azul y Terracota" },
      { Tienda: "ABIZI (12:12)", SellerSku: "10-NEG-34 - 110-JAC-34 - 70-ANIPRI-34", ShopSku: "160198500", QuantityFalabella: "0", Name: "Tripack Alpargatas Iberia de Lona Negra, Jacarandá y Animal Print" },
      { Tienda: "OFERTAS (15:49)", SellerSku: "10-NEG-35 - 110-JAC-35 - 80-3-TUR-35", ShopSku: "(vacío)", QuantityFalabella: "(vacío)", Name: "Tripack Alpargatas Iberia de Lona Negra, Jacarandá y Turquesa" },
      { Tienda: "CRAZY (15:49)", SellerSku: "10-NEG-35 - 15-ROJ-35 - 68-VERPET-35", ShopSku: "(vacío)", QuantityFalabella: "(vacío)", Name: "Tripack Alpargatas Iberia de Lona Negra, Roja y Verde Petróleo" },
      { Tienda: "CRAZY (15:49)", SellerSku: "10-NEG-39 - 30-CRU-39 - 5-AZU-39", ShopSku: "160507412", QuantityFalabella: "50", Name: "Tripack Alpargatas Iberia de Lona Negra, Crudo y Azul" },
    ],
  },
  "Actualización Precios": {
    role: "Actualización Precios",
    purposeSummary:
      "Template SellerPriceTemplate descargado por tienda que se cruza con la Fuente #2 (Excel de Precios) para generar los archivos 3, 4 y 5 de corrección masiva.",
    connectionToStockAndPrices:
      "Conecta directamente el Excel Maestro de Precios con cada tienda usando su ShopSku propio. Garantiza que el precio normal, la Regla del 90 y la hora fin 23:59:59 coincidan en las 3 cuentas.",
    columns: [
      { colLetter: "A", header: "SellerSku", dataType: "Texto", ruleOrMapping: "Cruza contra 'SKU ML' del Excel de Precios", sampleValue: "RIP-TUL-101-M" },
      { colLetter: "B", header: "ShopSku", dataType: "ID Falabella", ruleOrMapping: "Obligatorio usar el ShopSku descargado de esa misma tienda (nunca cruzar entre tiendas)", sampleValue: "159812301" },
      { colLetter: "C", header: "PriceFalabella", dataType: "Entero CLP", ruleOrMapping: "Se compara con 'Precio Final Redondeo'. Si difiere → Archivo 5_DISCREPANCIA_APROBAR", sampleValue: "$49.990" },
      { colLetter: "D", header: "SalePriceFalabella", dataType: "Entero CLP", ruleOrMapping: "Se compara con Regla del 90. Si falta o está mal redondeado → Archivo 3_CARGA", sampleValue: "$42.590" },
      { colLetter: "E:F", header: "SaleStartDate · SaleEndDate", dataType: "YYYY-MM-DD HH:mm:ss", ruleOrMapping: "Si SaleEndDate termina en 00:00:00 en vez de 23:59:59 → Archivo 4_CARGA", sampleValue: "2026-10-31 23:59:59" },
    ],
    sampleSheetRows: [
      { Archivo: "2_REVISION (OK)", Tienda: "OFERTAS", SellerSku: "RIP-200-5-L", ShopSku: "159701045", "Normal Fuente": "$49.490", "Normal Tienda": "$49.490", "Oferta Regla 90": "$42.090", "Oferta Tienda": "$42.090", Vigencia: "23:59:59" },
      { Archivo: "3_CARGA (Regla 90)", Tienda: "ABIZI", SellerSku: "RIP-TUL-101-M", ShopSku: "159812301", "Normal Fuente": "$49.990", "Normal Tienda": "$49.990", "Oferta Regla 90": "$42.590", "Oferta Tienda": "$42.490", Vigencia: "23:59:59" },
      { Archivo: "3_CARGA (Sin oferta)", Tienda: "CRAZY", SellerSku: "RIP-569-2-XL", ShopSku: "149104812", "Normal Fuente": "$34.990", "Normal Tienda": "$34.990", "Oferta Regla 90": "$31.490", "Oferta Tienda": "(vacío)", Vigencia: "—" },
      { Archivo: "4_CARGA (Hora fin)", Tienda: "ABIZI", SellerSku: "RIP-799-4-M", ShopSku: "148295310", "Normal Fuente": "$36.990", "Normal Tienda": "$36.990", "Oferta Regla 90": "$33.290", "Oferta Tienda": "$33.290", Vigencia: "00:00:00 → 23:59:59" },
      { Archivo: "5_DISCREPANCIA", Tienda: "CRAZY", SellerSku: "RIP-ROMA-10-S", ShopSku: "149108901", "Normal Fuente": "$31.990", "Normal Tienda": "$29.990", "Oferta Regla 90": "$28.790", "Oferta Tienda": "$26.990", Vigencia: "23:59:59" },
    ],
  },
};

export interface FalabellaStoreMeta {
  id: FalabellaStoreId;
  name: string;
  shortName: string;
  accountCode: string;
  lastStockCut: string;
  lastPriceCut: string;
  totalCatalogSkus: number;
  brandonAssignedSkus: number;
  brandonInCatalogSkus: number;
  stock50Skus: number;
  stockZeroSkus: number;
  emptyShopSkuCount: number;
  missingPhotoSkus: number;
  media400Alerts: number;
  unexAlerts: number;
  selfCollisionAlerts: number;
  priceOkSkus: number;
  priceFile3OfferSkus: number;
  priceFile4EndDateSkus: number;
  priceFile5NormalDiscrepancySkus: number;
}

export interface FalabellaMasterSource {
  index: 1 | 2 | 3 | 4 | 5;
  role: "Responsables" | "Precios" | "URL Fotos" | "ProductStock" | "Actualización Precios";
  fileName: string;
  driveFolder: string;
  sheetOrFormat: string;
  joinKey: string;
  lastUpdated: string;
  totalRows: number;
  status: "Vigentes · Conciliado" | "Corte activo 24-11" | "En revisión parcial";
  externalUrl?: string;
  notes: string;
}

export interface FalabellaBrandCatalog {
  id: Exclude<FalabellaBrandId, "all">;
  brandName: string;
  campaignName: string;
  badge: string;
  discountRule: string;
  categoryTemplate: string;
  drivePath: string;
  driveUrl?: string;
  sheetUrl?: string;
  totalMasterSkus: number;
  totalModels: number;
  brandonModels: number;
  brandonSkus: number;
  publishedAllThreeStores: number;
  pendingOrBlockedSkus: number;
  summaryNote: string;
  fiveSources: FalabellaMasterSource[];
}

export interface DriveFolderDistribution {
  id: string;
  folderPath: string;
  brandId: Exclude<FalabellaBrandId, "all">;
  purpose: string;
  fileCount: number;
  modelsCount: number;
  skusCount: number;
  abiziInCatalog: number;
  crazyInCatalog: number;
  ofertasInCatalog: number;
  stockActivePct: number;
  lastCut: string;
  status: "Conciliado 3 tiendas" | "En catálogo · Revisar alertas" | "Pendiente de foto" | "En preparación lote";
  highlightNote: string;
}

export interface FalabellaResponsibleMetric {
  name: string;
  roleLabel: string;
  brandsLabel: string;
  iberiaSkus: number;
  ripholia35Skus: number;
  ripholia15Skus: number;
  totalAssignedSkus: number;
  modelsCount: number;
  declaredTemplateCreated: number;
  declaredUploaded: number;
  observedAbizi: number;
  observedCrazy: number;
  observedOfertas: number;
  pendingPhotoOrBlock: number;
  lastActivity: string;
  note: string;
}

export type StockDiagnosticStatus =
  | "ok_stock50"
  | "warn_media400"
  | "warn_stock0"
  | "err_empty_shopsku"
  | "missing_photo";

export interface ProductStockStoreCell {
  inCatalog: boolean;
  shopSku: string;
  quantity: number | null;
  declaredStatus: "Subida" | "En Espera";
  feedAlert: "Ninguna" | "Media 400" | "Media 400 + UNEX" | "UNEX" | "EAN en uso (auto)" | "SKU en uso (auto)";
}

export interface ProductStockRow {
  id: string;
  excelRow: number;
  brandId: Exclude<FalabellaBrandId, "all">;
  brandLabel: string;
  driveFolder: string;
  batchFile: string;
  parentSku: string;
  sellerSku: string;
  name: string;
  size: string;
  ean13: string;
  responsible: string;
  normalPrice: number;
  salePrice?: number | null;
  packagePieces: number;
  hasMainPhoto: boolean;
  diagnostic: StockDiagnosticStatus;
  diagnosticNote: string;
  stores: Record<FalabellaStoreId, ProductStockStoreCell>;
}

export interface CompactCatalogFolderSummary {
  folder: string;
  brandId: Exclude<FalabellaBrandId, "all">;
  modelsCount: number;
  skusCount: number;
  abiziInCatalog: number;
  crazyInCatalog: number;
  ofertasInCatalog: number;
  stockActivePct: number;
  stockZeroCount: number;
}

export interface FalabellaCatalogPayload {
  generatedAt: string;
  cutDates: Record<FalabellaStoreId, string>;
  totalSkus: number;
  brandCounts: Record<string, number>;
  diagCounts: Record<string, number>;
  storeSummary: Record<
    FalabellaStoreId,
    {
      totalCatalogSkus: number;
      stockPositiveSkus: number;
      stockZeroSkus: number;
      emptyShopSkuCount: number;
      media400Alerts: number;
      unexAlerts: number;
      selfCollisionAlerts: number;
    }
  >;
  foldersSummary: CompactCatalogFolderSummary[];
  dictionaries: {
    brands: Exclude<FalabellaBrandId, "all">[];
    folders: string[];
    responsibles: string[];
    alerts: ProductStockStoreCell["feedAlert"][];
    diags: StockDiagnosticStatus[];
  };
  /**
   * [0:sku, 1:parent, 2:name, 3:size, 4:brandIdx, 5:folderIdx, 6:respIdx,
   *  7:normalPrice, 8:salePrice, 9:excelRow, 10:diagIdx,
   *  11:abShop, 12:abQty, 13:abAlertIdx,
   *  14:crShop, 15:crQty, 16:crAlertIdx,
   *  17:ofShop, 18:ofQty, 19:ofAlertIdx]
   */
  rows: Array<
    [
      string,
      string,
      string,
      string,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      string | null,
      number | null,
      number,
      string | null,
      number | null,
      number,
      string | null,
      number | null,
      number
    ]
  >;
}

export const BRAND_LABEL_MAP: Record<Exclude<FalabellaBrandId, "all">, string> = {
  iberia_15: "Alpargatas Iberia",
  ripholia_15: "Ripholia 15",
  ripholia_35: "Ripholia 35",
  lady_genny: "Lady Genny",
  albalux: "Albalux",
  otros: "Otros Bodega",
};

const IBERIA_NUM_PREFIXES = new Set([
  "5", "10", "15", "20", "25", "30", "40", "45", "50",
  "60", "65", "68", "70", "75", "78", "80", "90", "100", "105", "110",
]);

export function classifySkuBrandAndFolder(
  sku: string,
  name: string
): { brandId: Exclude<FalabellaBrandId, "all">; driveFolder: string } {
  const s = sku.trim().toUpperCase();
  const n = (name || "").toUpperCase();
  const parts = s.split("-");
  const first = parts[0] || "";
  const fam = first === "L" && parts.length > 1 ? `L-${parts[1]}` : first;

  if (fam === "L-RIP" || s.startsWith("L-RIP-")) {
    return { brandId: "ripholia_35", driveFolder: "RIPHOLIA / Plantillas duplicadas 35" };
  }
  if (fam === "RIP" || fam === "TULIPAN" || s.startsWith("RIP-") || n.includes("RIPHOLIA")) {
    return { brandId: "ripholia_15", driveFolder: "RIPHOLIA / Catálogo Precio 15" };
  }
  if (first === "145" || n.includes("ALBALUX")) {
    return { brandId: "albalux", driveFolder: "ALBALUX / Plantillas listas" };
  }
  if (IBERIA_NUM_PREFIXES.has(first) || fam === "L-90" || n.includes("ALPARGATA") || n.includes("IBERIA")) {
    return {
      brandId: "iberia_15",
      driveFolder: sku.includes(" - ") || parts.length >= 5 ? "IBERIA / Pack & Tripack 15" : "IBERIA / Individuales 15",
    };
  }
  if (fam === "A" || fam === "L-A") {
    return { brandId: "otros", driveFolder: "Bodega / Alimentos & Aceites" };
  }
  if (fam === "D" || fam === "L-D") {
    return { brandId: "otros", driveFolder: "Bodega / Mascotas" };
  }
  if (first === "L") {
    return { brandId: "lady_genny", driveFolder: "LADY GENNY / PLANILLAS DUPLICADAS" };
  }
  return { brandId: "lady_genny", driveFolder: "LADY GENNY / Catálogo & Stock Diario" };
}

export function computeRowDiagnostic(
  stores: Record<FalabellaStoreId, ProductStockStoreCell>,
  hasMainPhoto: boolean
): { diagnostic: StockDiagnosticStatus; diagnosticNote: string } {
  const list = [stores.abizi, stores.crazy, stores.ofertas];
  const inAny = list.some((c) => c.inCatalog);
  if (!hasMainPhoto || !inAny) {
    return {
      diagnostic: "missing_photo",
      diagnosticNote: "Pendiente de foto principal o no presente aún en ProductStock de las 3 tiendas.",
    };
  }
  const emptyStores = (["abizi", "crazy", "ofertas"] as FalabellaStoreId[]).filter(
    (st) => stores[st].inCatalog && !stores[st].shopSku
  );
  if (emptyStores.length > 0) {
    return {
      diagnostic: "err_empty_shopsku",
      diagnosticNote: `SellerSku presente sin ShopSku asignado en: ${emptyStores.join(", ").toUpperCase()}.`,
    };
  }
  const zeroStores = (["abizi", "crazy", "ofertas"] as FalabellaStoreId[]).filter(
    (st) => stores[st].inCatalog && stores[st].quantity === 0
  );
  if (zeroStores.length > 0) {
    return {
      diagnostic: "warn_stock0",
      diagnosticNote: `Stock = 0 detectado en: ${zeroStores.join(", ").toUpperCase()}. Revisar reposición o bloque de 20 filas.`,
    };
  }
  const mediaStores = (["abizi", "crazy", "ofertas"] as FalabellaStoreId[]).filter(
    (st) => stores[st].feedAlert === "Media 400" || stores[st].feedAlert === "Media 400 + UNEX"
  );
  if (mediaStores.length > 0) {
    return {
      diagnostic: "warn_media400",
      diagnosticNote: `Con stock activo, pero reportó alerta Media upload failed (400) en: ${mediaStores.join(", ").toUpperCase()}.`,
    };
  }
  return {
    diagnostic: "ok_stock50",
    diagnosticNote: "Con stock disponible y ShopSku válido en las tiendas donde está publicado.",
  };
}

export function hydrateCatalogRows(payload: FalabellaCatalogPayload): ProductStockRow[] {
  const { brands, folders, responsibles, alerts, diags } = payload.dictionaries;
  return payload.rows.map((t, idx) => {
    const brandId = brands[t[4]] || "otros";
    const driveFolder = folders[t[5]] || "Drive Falabella";
    const responsible = responsibles[t[6]] || "Equipo Falabella";
    const diagnostic = diags[t[10]] || "ok_stock50";

    const buildCell = (
      shop: string | null,
      qty: number | null,
      alertIdx: number
    ): ProductStockStoreCell => {
      const inCatalog = shop !== null;
      return {
        inCatalog,
        shopSku: shop || "",
        quantity: qty,
        declaredStatus: inCatalog ? "Subida" : "En Espera",
        feedAlert: alerts[alertIdx] || "Ninguna",
      };
    };

    const stores: Record<FalabellaStoreId, ProductStockStoreCell> = {
      abizi: buildCell(t[11], t[12], t[13]),
      crazy: buildCell(t[14], t[15], t[16]),
      ofertas: buildCell(t[17], t[18], t[19]),
    };

    const hasMainPhoto = diagnostic !== "missing_photo";
    const diagInfo = computeRowDiagnostic(stores, hasMainPhoto);

    return {
      id: `cat_${idx}_${t[0]}`,
      excelRow: t[9] || 0,
      brandId,
      brandLabel: BRAND_LABEL_MAP[brandId],
      driveFolder,
      batchFile: driveFolder,
      parentSku: t[1],
      sellerSku: t[0],
      name: t[2],
      size: t[3] || "—",
      ean13: "—",
      responsible,
      normalPrice: t[7] || 0,
      salePrice: t[8] || null,
      packagePieces: 1,
      hasMainPhoto,
      diagnostic,
      diagnosticNote: diagInfo.diagnosticNote,
      stores,
    };
  });
}

export type PriceAuditBucket =
  | "ok"
  | "archivo_3_sin_oferta"
  | "archivo_3_mal_redondeo"
  | "archivo_4_fecha_fin"
  | "archivo_5_discrepancia_normal";

export interface PriceUpdateAuditRow {
  id: string;
  brandId: Exclude<FalabellaBrandId, "all">;
  brandLabel: string;
  campaignLabel: string;
  storeId: FalabellaStoreId;
  storeName: string;
  parentSku: string;
  sellerSku: string;
  shopSku: string;
  name: string;
  responsible: string;
  masterNormalPrice: number;
  storeNormalPrice: number;
  discountPct: number;
  expectedSalePriceRule90: number;
  declaredSalePriceResponsables: number | null;
  storeSalePrice: number | null;
  saleStartDate: string;
  saleEndDate: string;
  bucket: PriceAuditBucket;
  targetFileLabel: string;
  auditNote: string;
}

/**
 * Regla del 90 oficial de Falabella / Ripholia:
 * Aplica el porcentaje de descuento y redondea SIEMPRE hacia arriba al siguiente entero terminado en 90.
 */
export function calculateRule90SalePrice(normalPrice: number, discountPct: number): number {
  if (!Number.isFinite(normalPrice) || normalPrice <= 0) return 0;
  if (!Number.isFinite(discountPct) || discountPct <= 0) return Math.round(normalPrice);
  const raw = normalPrice * (1 - discountPct / 100);
  const roundedInt = Math.ceil(raw);
  const rem = roundedInt % 100;
  if (rem === 90) return roundedInt;
  if (rem < 90) return roundedInt - rem + 90;
  return roundedInt + (100 - rem) + 90;
}

export const FALABELLA_STORES: Record<FalabellaStoreId, FalabellaStoreMeta> = {
  abizi: {
    id: "abizi",
    name: "ABIZI",
    shortName: "Abizi",
    accountCode: "SC-CL-ABIZI",
    lastStockCut: "2026-11-24 12:12",
    lastPriceCut: "2026-11-24 12:12",
    totalCatalogSkus: 16727,
    brandonAssignedSkus: 584,
    brandonInCatalogSkus: 540,
    stock50Skus: 520,
    stockZeroSkus: 20,
    emptyShopSkuCount: 0,
    missingPhotoSkus: 44,
    media400Alerts: 0,
    unexAlerts: 0,
    selfCollisionAlerts: 0,
    priceOkSkus: 3794 + 540,
    priceFile3OfferSkus: 119,
    priceFile4EndDateSkus: 463,
    priceFile5NormalDiscrepancySkus: 151,
  },
  crazy: {
    id: "crazy",
    name: "CRAZY FAMILY",
    shortName: "Crazy Family",
    accountCode: "SC-CL-CRAZY",
    lastStockCut: "2026-11-24 15:49",
    lastPriceCut: "2026-11-24 15:49",
    totalCatalogSkus: 16755,
    brandonAssignedSkus: 584,
    brandonInCatalogSkus: 540,
    stock50Skus: 520,
    stockZeroSkus: 15,
    emptyShopSkuCount: 5,
    missingPhotoSkus: 44,
    media400Alerts: 387,
    unexAlerts: 151,
    selfCollisionAlerts: 33,
    priceOkSkus: 3837 + 520,
    priceFile3OfferSkus: 66,
    priceFile4EndDateSkus: 443,
    priceFile5NormalDiscrepancySkus: 152,
  },
  ofertas: {
    id: "ofertas",
    name: "OFERTAS IMPERDIBLES",
    shortName: "Ofertas",
    accountCode: "SC-CL-OFERTAS",
    lastStockCut: "2026-11-24 15:49",
    lastPriceCut: "2026-11-24 15:49",
    totalCatalogSkus: 16722,
    brandonAssignedSkus: 584,
    brandonInCatalogSkus: 540,
    stock50Skus: 480,
    stockZeroSkus: 49,
    emptyShopSkuCount: 11,
    missingPhotoSkus: 44,
    media400Alerts: 371,
    unexAlerts: 60,
    selfCollisionAlerts: 11,
    priceOkSkus: 3803 + 480,
    priceFile3OfferSkus: 92,
    priceFile4EndDateSkus: 454,
    priceFile5NormalDiscrepancySkus: 151,
  },
};

export const FALABELLA_BRANDS: FalabellaBrandCatalog[] = [
  {
    id: "iberia_15",
    brandName: "Alpargatas Iberia",
    campaignName: "Pack & Tripack · Precio 15",
    badge: "Lote Activo · 24 Nov",
    discountRule: "Precio normal por talla ($27.390–$29.690) · 1 bulto físico (PackagePieces = 1)",
    categoryTemplate: "Categoría 4 · Calzado sin taco/plataforma (FB-10-NEG-100-AZUETN.xlsx)",
    drivePath: "Drive Falabella / Alpargatas Iberia / Pack & Tripack 15",
    driveUrl: "https://drive.google.com/drive/u/2/folders/14zNEp0IK_ZTlLDQENaa_51JUHIuxACi4",
    sheetUrl: "https://docs.google.com/spreadsheets/d/1PnMRxizLAPdk5Kils9xgtTfIRHwMTUyCAeh65z_0qa4/edit",
    totalMasterSkus: 11897,
    totalModels: 1560,
    brandonModels: 76,
    brandonSkus: 584,
    publishedAllThreeStores: 540,
    pendingOrBlockedSkus: 44,
    summaryNote:
      "540/584 SKU de Brandon ya figuran en ProductStock de Abizi, Crazy y Ofertas (69 del Piloto + 471 Restantes). Quedan 44 SKU en 4 packs pendientes de foto principal y revisión de alertas Media 400 / stock 0.",
    fiveSources: [
      {
        index: 1,
        role: "Responsables",
        fileName: "24_11_Responsables_FB_Iberia15_PACK_TRIPACK.xlsx",
        driveFolder: "Alpargatas / Maestros Drive",
        sheetOrFormat: "Hoja 1 (11.897 filas · 10 responsables)",
        joinKey: "SKU PADRE + SKU HIJO/VENDEDOR",
        lastUpdated: "2026-11-24 12:18",
        totalRows: 11897,
        status: "Corte activo 24-11",
        externalUrl: "https://docs.google.com/spreadsheets/d/1PnMRxizLAPdk5Kils9xgtTfIRHwMTUyCAeh65z_0qa4/edit",
        notes: "Brandon tiene 76 modelos y 584 SKU (filas 117:144 y 302:857). Desplegables con espacio final en J, K y L.",
      },
      {
        index: 2,
        role: "Precios",
        fileName: "AlpargatasIberia_Falabella_Precios_15.xlsx",
        driveFolder: "Alpargatas / Maestros Drive",
        sheetOrFormat: "Hoja 'Alpargatas Iberia 15' (encabezados fila 2)",
        joinKey: "SKU ML ↔ SKU HIJO/VENDEDOR",
        lastUpdated: "2026-11-17 13:15",
        totalRows: 11897,
        status: "Vigentes · Conciliado",
        notes: "Usa 'Precio Final Redondeo' como PriceFalabella. En 23 modelos de Brandon el precio varía por talla ($27.390 a $29.690).",
      },
      {
        index: 3,
        role: "URL Fotos",
        fileName: "IBERIA_URL_FOTOS_Pack_Tripack.xlsx",
        driveFolder: "Alpargatas / Maestros Drive",
        sheetOrFormat: "Hoja 1 (URL JPG 1–3 + Guía universal)",
        joinKey: "SKU Base ↔ SKU PADRE",
        lastUpdated: "2026-11-17 13:15",
        totalRows: 1560,
        status: "En revisión parcial",
        notes: "72 tripacks de Brandon con URL JPG 1080×1080 RGB en ofertasimperdibles.cl + SizeChartUrl. Faltan fotos de 4 packs (44 SKU).",
      },
      {
        index: 4,
        role: "ProductStock",
        fileName: "ProductStock_2026-11-24_121233 / 154918 / 154954.csv",
        driveFolder: "Alpargatas / Datos / {Abizi, Crazy, Ofertas}",
        sheetOrFormat: "CSV ';' (SellerSku · ShopSku · QuantityFalabella · Name)",
        joinKey: "SellerSku exacto",
        lastUpdated: "2026-11-24 15:49",
        totalRows: 50204,
        status: "Corte activo 24-11",
        notes: "540 SKU de Brandon presentes en las 3 tiendas (+540 en Crazy y +540 en Ofertas tras las cargas del 24-11).",
      },
      {
        index: 5,
        role: "Actualización Precios",
        fileName: "Control_Falabella_Brandon_2026-11-24.xlsx + FeedErrorReports",
        driveFolder: "Alpargatas / Datos & Errores",
        sheetOrFormat: "XLSX (4 pestañas) + 4 CSV de Seller Center",
        joinKey: "SellerSku + ShopSku propio de cada tienda",
        lastUpdated: "2026-11-24 15:50",
        totalRows: 1620,
        status: "Corte activo 24-11",
        notes: "Concilia presencia, ShopSku, bloques de 20 filas con stock 0 y alertas Media 400 / UNEX por tienda.",
      },
    ],
  },
  {
    id: "ripholia_15",
    brandName: "Ripholia",
    campaignName: "Catálogo General · Precio 15 (Oferta 10%)",
    badge: "Conciliado · 4.579 SKU/tienda",
    discountRule: "Oferta 10% con Regla del 90 (normal × 0,90 subido al siguiente 90)",
    categoryTemplate: "Multi-categoría Seller Center + SellerPriceTemplate por tienda",
    drivePath: "Drive Falabella / Ripholia / Datos & Actualizaciones Masivas 15",
    driveUrl: "https://drive.google.com/drive/u/2/folders/14zNEp0IK_ZTlLDQENaa_51JUHIuxACi4",
    sheetUrl: "https://docs.google.com/spreadsheets/d/1oBCHrTbaqJpSvPdIFw_2kWXHbod2ieR7/edit?gid=400957573#gid=400957573",
    totalMasterSkus: 4585,
    totalModels: 680,
    brandonModels: 95,
    brandonSkus: 640,
    publishedAllThreeStores: 4579,
    pendingOrBlockedSkus: 6,
    summaryNote:
      "Cierre verificado en Abizi, Crazy Family y Ofertas Imperdibles: 4.579 SKU publicados por tienda con precio normal, oferta del 10% y vigencia correctos (excluye 5 gift cards y capa RIP-9099-1; 93 SKU mapeados por alias -2XL/-2XS).",
    fiveSources: [
      {
        index: 1,
        role: "Responsables",
        fileName: "Responsables_FB_Ripholia_15.xlsx",
        driveFolder: "PRACTICA / Datos",
        sheetOrFormat: "Hoja principal (4.585 SKU)",
        joinKey: "SKU PADRE + SKU HIJO",
        lastUpdated: "2026-10-21 10:00",
        totalRows: 4585,
        status: "Vigentes · Conciliado",
        externalUrl: "https://docs.google.com/spreadsheets/d/1oBCHrTbaqJpSvPdIFw_2kWXHbod2ieR7/edit?gid=400957573#gid=400957573",
        notes: "Base maestra de asignación del catálogo histórico Ripholia Precio 15.",
      },
      {
        index: 2,
        role: "Precios",
        fileName: "Ripholia_Falabella_Precios_15_corregidos.xlsx",
        driveFolder: "PRACTICA / Datos",
        sheetOrFormat: "XLSX Maestro Precios 15",
        joinKey: "SKU Hijo (con soporte alias -2XL/-2XS)",
        lastUpdated: "2026-10-21 10:00",
        totalRows: 4585,
        status: "Vigentes · Conciliado",
        externalUrl: "https://docs.google.com/spreadsheets/d/1ZyaweV4Zok6Em6TmE73il_R6Rqo9h0NM/edit?pli=1&gid=2082182325#gid=2082182325",
        notes: "Define Precio Final Redondeo y oferta del 10% terminada en 90.",
      },
      {
        index: 3,
        role: "URL Fotos",
        fileName: "RIP URL FOTOS.xlsx",
        driveFolder: "PRACTICA / Datos & FOTOS",
        sheetOrFormat: "XLSX (3 URLs por modelo base)",
        joinKey: "Código base RIP-*",
        lastUpdated: "2026-10-21 10:00",
        totalRows: 680,
        status: "Vigentes · Conciliado",
        notes: "Repositorio central de imágenes de producto alojadas para Falabella.",
      },
      {
        index: 4,
        role: "ProductStock",
        fileName: "Exportaciones ProductStock 3 tiendas (Precio 15)",
        driveFolder: "PRACTICA / Datos / Actualizaciones Masivas",
        sheetOrFormat: "CSV / XLSX por tienda",
        joinKey: "SellerSku (exacto + 93 alias reconocidos)",
        lastUpdated: "2026-10-21 18:30",
        totalRows: 13737,
        status: "Vigentes · Conciliado",
        notes: "4.579 SKU activos en Abizi, 4.579 en Crazy y 4.579 en Ofertas.",
      },
      {
        index: 5,
        role: "Actualización Precios",
        fileName: "0_TEMPLATE → 1_FILTRO → 2_REVISION → 3/4/5_CARGA_<TIENDA>.xlsx",
        driveFolder: "PRACTICA / Datos / Actualizaciones Masivas / {ABIZI, CRAZY, OFERTAS}",
        sheetOrFormat: "SellerPriceTemplate oficial por tienda",
        joinKey: "SellerSku + ShopSku propio de la tienda",
        lastUpdated: "2026-10-21 18:30",
        totalRows: 13737,
        status: "Vigentes · Conciliado",
        notes: "Generados y verificados con actualizar_precios_tienda.py (0 errores).",
      },
    ],
  },
  {
    id: "ripholia_35",
    brandName: "Ripholia",
    campaignName: "Nuevos Lotes · Precio 35 (Oferta 15%)",
    badge: "Lotes 1–3 · 755 SKU Brandon",
    discountRule: "Oferta 15% con Regla del 90 (revisar excepción Tulipán $42.490 vs $42.590)",
    categoryTemplate: "Planillas Full por familia (Delantal 1656, Pantalones, Polerones, Joggers, Zapatillas)",
    drivePath: "Drive Falabella / Ripholia / Trabajos Realizados / Precio 35",
    driveUrl: "https://drive.google.com/drive/u/2/folders/14zNEp0IK_ZTlLDQENaa_51JUHIuxACi4",
    sheetUrl: "https://docs.google.com/spreadsheets/d/11gDJenpEKP18dkpWvLFCQhc174dKmg7SqDhjtyuF2PM/edit?pli=1&gid=0#gid=0",
    totalMasterSkus: 2450,
    totalModels: 380,
    brandonModels: 129,
    brandonSkus: 755,
    publishedAllThreeStores: 299,
    pendingOrBlockedSkus: 456,
    summaryNote:
      "Brandon tiene 129 modelos (755 SKU): Lote 1 (15 mod / 105 SKU) y Lote 2 (31 mod / 194 SKU) procesados; Lote 3 (64 mod / 437 SKU en 8 masivos ZC, PM, ROMA, Tulipán SC y Tulipán) verificado localmente. 19 modelos de turbantes pendientes de plantilla base 3049.",
    fiveSources: [
      {
        index: 1,
        role: "Responsables",
        fileName: "Responsables_FB_Ripholia_35.xlsx",
        driveFolder: "PRACTICA / Datos",
        sheetOrFormat: "XLSX Asignación Precio 35",
        joinKey: "SKU PADRE (L-RIP-* / RIP-*) + SKU HIJO",
        lastUpdated: "2026-10-23 09:30",
        totalRows: 2450,
        status: "Vigentes · Conciliado",
        externalUrl: "https://docs.google.com/spreadsheets/d/11gDJenpEKP18dkpWvLFCQhc174dKmg7SqDhjtyuF2PM/edit?pli=1&gid=0#gid=0",
        notes: "5 modelos asignados a Brandon (L-RIP-2282..2287) ya habían sido hechos por otro compañero (hechos_por_otro.json).",
      },
      {
        index: 2,
        role: "Precios",
        fileName: "Ripholia_Falabella_Precios_35_corregidos.xlsx",
        driveFolder: "PRACTICA / Datos",
        sheetOrFormat: "XLSX Maestro Precios 35",
        joinKey: "SKU Hijo exacto",
        lastUpdated: "2026-10-23 09:30",
        totalRows: 2450,
        status: "En revisión parcial",
        notes: "En 119 variantes Tulipán (normal $49.990) Responsables indica $42.490 y la fórmula 15% Regla del 90 da $42.590.",
      },
      {
        index: 3,
        role: "URL Fotos",
        fileName: "RIP URL FOTOS.xlsx",
        driveFolder: "PRACTICA / Datos",
        sheetOrFormat: "XLSX (URLs de imagen principal y secundarias)",
        joinKey: "Código base sin prefijo L-",
        lastUpdated: "2026-10-23 09:30",
        totalRows: 380,
        status: "Vigentes · Conciliado",
        notes: "Cruza las 3 URLs por modelo quitando prefijo de lote L- cuando corresponde.",
      },
      {
        index: 4,
        role: "ProductStock",
        fileName: "ProductStock & Planillas Full (Delantal, Pantalones, Zapatillas...)",
        driveFolder: "PRACTICA / Planillas Full & Trabajos Realizados / Precio 35",
        sheetOrFormat: "8 masivos Lote 3 + 3 masivos Lote 2 + cortes de tienda",
        joinKey: "SellerSku + EAN-13 único (codigos_barras.json)",
        lastUpdated: "2026-10-23 17:15",
        totalRows: 736,
        status: "En revisión parcial",
        notes: "Falta plantilla categoría 3049 para 19 modelos de turbantes.",
      },
      {
        index: 5,
        role: "Actualización Precios",
        fileName: "SellerPriceTemplate 35 + INFORME_LOTE3_BRANDON_35_2026-10-23.md",
        driveFolder: "PRACTICA / Trabajos Realizados / Precio 35",
        sheetOrFormat: "Auditoría estado_precio35.py & verificar_lote.py",
        joinKey: "SellerSku + ShopSku por tienda",
        lastUpdated: "2026-10-23 17:15",
        totalRows: 736,
        status: "Vigentes · Conciliado",
        notes: "Verificación independiente local 0 errores en los 8 masivos del lote 3.",
      },
    ],
  },
  {
    id: "lady_genny",
    brandName: "Lady Genny",
    campaignName: "Lencería, Pijamas & Stock Diario (stock_LG)",
    badge: "Drive · 150+ planillas & 18 cortes stock",
    discountRule: "Catálogo base + Duplicadas (FB-L-* / FB-L-S-*) + Sincronización diaria STOCK LADY GENNY",
    categoryTemplate: "15 Plantillas base (Calcetines, Pijamas, Ropa interior, Pantimedias, Bodys, Batas, Carteras...)",
    drivePath: "Compartidos conmigo > Falabella > LADY GENNY & STOCK LADY GENNY",
    driveUrl: "https://drive.google.com/drive/folders/1FEyLmQR1kqokRQIlOFnu7EG4P7k2rRMv",
    totalMasterSkus: 3200,
    totalModels: 260,
    brandonModels: 0,
    brandonSkus: 0,
    publishedAllThreeStores: 2850,
    pendingOrBlockedSkus: 350,
    summaryNote:
      "Operación de alto volumen en Drive con 4 subcarpetas (Planillas express con 14 bases de categoría, PlanillasCreadasExpress, Planillas FB Sebastian Villanueva y PLANILLAS DUPLICADAS) más la carpeta hermana STOCK LADY GENNY con 18 cortes diarios (stock_LG_23-09 a stock_LG_16-11).",
    fiveSources: [
      {
        index: 1,
        role: "Responsables",
        fileName: "RESPONSABLES_FALABELLA.xlsx & RESPONSABLES_PLANILLAS_DUPLICADAS",
        driveFolder: "Falabella / LADY GENNY & PLANILLAS DUPLICADAS",
        sheetOrFormat: "XLSX + Google Sheets por generación",
        joinKey: "Código modelo (Y-*, P-*, MP-*, C-*, D-*, A-*, S-*)",
        lastUpdated: "2026-10-19 14:00",
        totalRows: 3200,
        status: "Vigentes · Conciliado",
        notes: "Controla tanto las planillas express originales como las duplicadas FB-L-* y FB-L-S-*.",
      },
      {
        index: 2,
        role: "Precios",
        fileName: "Precios integrados en RESPONSABLES_FALABELLA & Duplicadas",
        driveFolder: "Falabella / LADY GENNY",
        sheetOrFormat: "Columnas de precio normal y oferta por línea",
        joinKey: "SKU Hijo / Variante talla-color",
        lastUpdated: "2026-10-19 14:00",
        totalRows: 3200,
        status: "Vigentes · Conciliado",
        notes: "Incluye subcarpeta '1 Cesar Ortiz Por subir a las plataformas' (21 archivos FB-L-S-*.xlsx).",
      },
      {
        index: 3,
        role: "URL Fotos",
        fileName: "Enlaces de imágenes embebidos en individuales FB-*.xlsx",
        driveFolder: "Falabella / LADY GENNY / 140+ archivos FB-*.xlsx",
        sheetOrFormat: "Columnas finales de URL de imagen por plantilla",
        joinKey: "SKU Padre",
        lastUpdated: "2026-10-27 11:00",
        totalRows: 260,
        status: "Vigentes · Conciliado",
        notes: "Más de 260 modelos distribuidos entre raíz, Express y Duplicadas.",
      },
      {
        index: 4,
        role: "ProductStock",
        fileName: "stock_LG_16-11.xlsx (18 cortes históricos en STOCK LADY GENNY)",
        driveFolder: "Falabella / STOCK LADY GENNY",
        sheetOrFormat: "18 archivos stock_LG_DD-MM.xlsx (23 sept → 16 nov)",
        joinKey: "SellerSku ↔ Stock diario de bodega",
        lastUpdated: "2026-11-16 10:30",
        totalRows: 3200,
        status: "Corte activo 24-11",
        notes: "Flujo especializado de actualización continua de inventario físico de bodega.",
      },
      {
        index: 5,
        role: "Actualización Precios",
        fileName: "Planillas Express (15 bases de categoría Seller Center)",
        driveFolder: "Falabella / LADY GENNY / Planillas express",
        sheetOrFormat: "14 bases en Planillas express + Planilla-carterasBolsos.xlsx",
        joinKey: "Categoría Falabella + ShopSku por tienda",
        lastUpdated: "2026-10-27 11:00",
        totalRows: 15,
        status: "Vigentes · Conciliado",
        notes: "Calcetines, Conjuntos pijama, Pantalones pijama, Camisas/blusas, Pantimedias, Bodys, Batas, Sostenes, Pantuflas, Toallas...",
      },
    ],
  },
  {
    id: "albalux",
    brandName: "Albalux",
    campaignName: "Aseo & Hogar (Detergentes · Cloros · Ambientadores)",
    badge: "Drive · 31 carpetas SKU fotos",
    discountRule: "Formatos por volumen (500ml, 900cc, 1L, 3L, 5L, 20L) · Códigos 145-3XX-XXX",
    categoryTemplate: "3 Plantillas Full (planilla-Detergentes-full, ambientadores-full, cloros-full)",
    drivePath: "Compartidos conmigo > Falabella > ALBALUX",
    driveUrl: "https://drive.google.com/drive/folders/1bVHy18lUok0rZYNAWAizL_-Ye_mjsEqy",
    totalMasterSkus: 185,
    totalModels: 31,
    brandonModels: 0,
    brandonSkus: 0,
    publishedAllThreeStores: 154,
    pendingOrBlockedSkus: 31,
    summaryNote:
      "Línea de productos químicos y limpieza de hogar en Drive con 3 plantillas Full por categoría, hoja RESPONSABLES_FB_ALBALUX, hoja URL_ALBA_fotos y carpeta IMAGENES LISTAS organizada en 31 subcarpetas por SKU.",
    fiveSources: [
      {
        index: 1,
        role: "Responsables",
        fileName: "RESPONSABLES_FB_ALBALUX",
        driveFolder: "Falabella / ALBALUX",
        sheetOrFormat: "Google Sheets",
        joinKey: "Código numérico 145-XXX-XXX-TIPO-VOL",
        lastUpdated: "2026-09-15 16:00",
        totalRows: 185,
        status: "Vigentes · Conciliado",
        notes: "Asignación de detergentes, cloros, lavalozas, jabones, renovadores y ambientadores.",
      },
      {
        index: 2,
        role: "Precios",
        fileName: "Tabla de precios por formato (500M / 900C / 1L / 3L / 5L / 20L)",
        driveFolder: "Falabella / ALBALUX",
        sheetOrFormat: "Integrado en RESPONSABLES_FB_ALBALUX",
        joinKey: "SKU Vendedor por litraje",
        lastUpdated: "2026-09-15 16:00",
        totalRows: 185,
        status: "Vigentes · Conciliado",
        notes: "Controla peso logístico por litraje (hasta bidones de 20L).",
      },
      {
        index: 3,
        role: "URL Fotos",
        fileName: "URL_ALBA_fotos + carpeta IMAGENES LISTAS (31 carpetas SKU)",
        driveFolder: "Falabella / ALBALUX / IMAGENES LISTAS",
        sheetOrFormat: "Google Sheets + 31 carpetas (145-301-637-REN-20L, etc.)",
        joinKey: "Carpeta SKU ↔ URL pública",
        lastUpdated: "2026-09-03 18:00",
        totalRows: 31,
        status: "Vigentes · Conciliado",
        notes: "Cada producto tiene su propia carpeta de fotografías procesadas en Drive.",
      },
      {
        index: 4,
        role: "ProductStock",
        fileName: "Plantillas listas / FB-145-304-496-CLO-900C.xlsx",
        driveFolder: "Falabella / ALBALUX / Plantillas listas",
        sheetOrFormat: "XLSX por producto y categoría",
        joinKey: "SellerSku 145-*",
        lastUpdated: "2026-09-04 12:00",
        totalRows: 185,
        status: "Vigentes · Conciliado",
        notes: "Cruza contra el catálogo de las 3 tiendas en ProductStock.",
      },
      {
        index: 5,
        role: "Actualización Precios",
        fileName: "planilla-Detergentes-full / ambientadores-full / cloros-full.xlsx",
        driveFolder: "Falabella / ALBALUX",
        sheetOrFormat: "3 Plantillas Full oficiales de categoría Falabella",
        joinKey: "Categoría Aseo & Hogar",
        lastUpdated: "2026-09-04 12:00",
        totalRows: 3,
        status: "Vigentes · Conciliado",
        notes: "Bases maestras con validaciones para productos líquidos y químicos.",
      },
    ],
  },
  {
    id: "otros",
    brandName: "Otros Bodega",
    campaignName: "Alimentos & Aceites (A-*) · Mascotas (D-*)",
    badge: "ProductStock · 98 SKUs",
    discountRule: "Catálogo complementario detectado en Abizi, Crazy Family y Ofertas Imperdibles",
    categoryTemplate: "Categorías Hogar, Alimentos Gourmet y Mascotas",
    drivePath: "Bodega / Líneas complementarias en ProductStock",
    totalMasterSkus: 98,
    totalModels: 82,
    brandonModels: 0,
    brandonSkus: 0,
    publishedAllThreeStores: 98,
    pendingOrBlockedSkus: 0,
    summaryNote:
      "Incluye 64 SKUs de Aceites de Oliva / Aceto Balsámico (prefijos A-* y L-A-*) y 34 SKUs de collares y accesorios para mascotas (D-* y L-D-*) presentes en las 3 cuentas de Falabella.",
    fiveSources: [
      {
        index: 1,
        role: "Responsables",
        fileName: "Asignación Bodega Complementaria",
        driveFolder: "Bodega / Catálogo General",
        sheetOrFormat: "Control interno",
        joinKey: "SKU Vendedor (A-* / D-*)",
        lastUpdated: "2026-11-24 15:49",
        totalRows: 98,
        status: "Corte activo 24-11",
        notes: "Separado de Lady Genny para mantener el filtrado por marca 100% limpio.",
      },
      {
        index: 2,
        role: "Precios",
        fileName: "SellerPriceTemplate 3 tiendas",
        driveFolder: "Actualizaciones Masivas",
        sheetOrFormat: "XLSX Seller Center",
        joinKey: "SellerSku + ShopSku",
        lastUpdated: "2026-10-21 11:22",
        totalRows: 98,
        status: "Vigentes · Conciliado",
        notes: "Precios sincronizados desde SellerPriceTemplate.",
      },
      {
        index: 3,
        role: "URL Fotos",
        fileName: "Multimedia publicada en Seller Center",
        driveFolder: "Bodega / Fotos",
        sheetOrFormat: "URLs activas",
        joinKey: "SKU Padre",
        lastUpdated: "2026-10-21 11:22",
        totalRows: 82,
        status: "Vigentes · Conciliado",
        notes: "Fichas activas en las 3 tiendas.",
      },
      {
        index: 4,
        role: "ProductStock",
        fileName: "ProductStock_2026-11-24 (Abizi / Crazy / Ofertas)",
        driveFolder: "Alpargatas / Datos",
        sheetOrFormat: "CSV ';'",
        joinKey: "SellerSku",
        lastUpdated: "2026-11-24 15:49",
        totalRows: 98,
        status: "Corte activo 24-11",
        notes: "98 SKUs presentes en las 3 tiendas (92% Alimentos y 100% Mascotas con stock activo).",
      },
      {
        index: 5,
        role: "Actualización Precios",
        fileName: "SellerPriceTemplate_2026-10-21.xlsx",
        driveFolder: "Actualizaciones Masivas",
        sheetOrFormat: "XLSX Seller Center",
        joinKey: "ShopSku por tienda",
        lastUpdated: "2026-10-21 11:22",
        totalRows: 98,
        status: "Vigentes · Conciliado",
        notes: "Base de auditoría de precios por tienda.",
      },
    ],
  },
];

export const DRIVE_FOLDERS_DISTRIBUTION: DriveFolderDistribution[] = [
  {
    id: "drv_iberia_piloto",
    folderPath: "Alpargatas / Planillas masivas / ABIZI_IBERIA_TRIPACK_PILOTO_69_SKU.xlsx",
    brandId: "iberia_15",
    purpose: "Lote Piloto Tripacks Iberia (primeros 10 modelos de Brandon · PackagePieces = 1)",
    fileCount: 11,
    modelsCount: 10,
    skusCount: 69,
    abiziInCatalog: 69,
    crazyInCatalog: 69,
    ofertasInCatalog: 69,
    stockActivePct: 100,
    lastCut: "2026-11-24 15:49",
    status: "Conciliado 3 tiendas",
    highlightNote: "69/69 con ShopSku y Stock = 50 en Abizi, Crazy y Ofertas. Revisar solo fotos con alerta Media 400 (52 en Crazy, 44 en Ofertas).",
  },
  {
    id: "drv_iberia_restantes",
    folderPath: "Alpargatas / Planillas masivas / ABIZI_IBERIA_TRIPACK_RESTANTES_471_SKU.xlsx",
    brandId: "iberia_15",
    purpose: "Ampliación 62 Tripacks Iberia con foto registrada (62 individuales + 1 masivo)",
    fileCount: 63,
    modelsCount: 62,
    skusCount: 471,
    abiziInCatalog: 471,
    crazyInCatalog: 471,
    ofertasInCatalog: 471,
    stockActivePct: 92,
    lastCut: "2026-11-24 15:49",
    status: "En catálogo · Revisar alertas",
    highlightNote: "471/471 creados en las 3 tiendas. Bloques de 20 filas con stock 0 (20 Abizi, 15 Crazy, 49 Ofertas) y sin ShopSku (5 Crazy, 11 Ofertas).",
  },
  {
    id: "drv_iberia_sin_foto",
    folderPath: "Alpargatas / Planillas pendientes de foto / FB-10-NEG-*.xlsx",
    brandId: "iberia_15",
    purpose: "4 Packs Iberia con planilla individual lista pero sin URL de foto principal",
    fileCount: 4,
    modelsCount: 4,
    skusCount: 44,
    abiziInCatalog: 0,
    crazyInCatalog: 0,
    ofertasInCatalog: 0,
    stockActivePct: 0,
    lastCut: "2026-11-24 15:49",
    status: "Pendiente de foto",
    highlightNote: "Modelos 10-NEG-15-ROJ (9), 10-NEG-20-MEZ (11), 10-NEG-25-1 (9) y 10-NEG-30-CRU (15). Filas 410:418, 550:560, 688:696 y 810:824.",
  },
  {
    id: "drv_ripholia15_act",
    folderPath: "PRACTICA / Datos / Actualizaciones Masivas / {ABIZI, CRAZY, OFERTAS}",
    brandId: "ripholia_15",
    purpose: "Templates 0..5 SellerPriceTemplate y cierre de campaña Precio 15 (Oferta 10%)",
    fileCount: 24,
    modelsCount: 680,
    skusCount: 4579,
    abiziInCatalog: 4579,
    crazyInCatalog: 4579,
    ofertasInCatalog: 4579,
    stockActivePct: 99,
    lastCut: "2026-10-21 18:30",
    status: "Conciliado 3 tiendas",
    highlightNote: "4.579 SKU publicados en cada tienda con Precio Final Redondeo y oferta 10% Regla del 90 validada.",
  },
  {
    id: "drv_ripholia35_lote12",
    folderPath: "PRACTICA / Trabajos Realizados / Precio 35 / Lotes 1 y 2 (Delantales, Polerones, Joggers)",
    brandId: "ripholia_35",
    purpose: "Primeros 46 modelos de Brandon en Precio 35 (15 Lote 1 + 31 Lote 2)",
    fileCount: 50,
    modelsCount: 46,
    skusCount: 299,
    abiziInCatalog: 175,
    crazyInCatalog: 175,
    ofertasInCatalog: 299,
    stockActivePct: 85,
    lastCut: "2026-10-23 11:00",
    status: "En catálogo · Revisar alertas",
    highlightNote: "21 modelos (124 SKU de joggers 569 y polerones 599) subidos en Ofertas; pendientes de replicar carga en Abizi y Crazy.",
  },
  {
    id: "drv_ripholia35_lote3",
    folderPath: "RIPHOLIA / Plantillas duplicadas 35 Listas & Masivos Lote 3",
    brandId: "ripholia_35",
    purpose: "12 carpetas de colaboradores en Drive + 8 masivos Lote 3 de Brandon (ZC, PM, ROMA, Tulipán)",
    fileCount: 72,
    modelsCount: 64,
    skusCount: 437,
    abiziInCatalog: 318,
    crazyInCatalog: 318,
    ofertasInCatalog: 318,
    stockActivePct: 73,
    lastCut: "2026-10-23 17:15",
    status: "En preparación lote",
    highlightNote: "119 variantes Tulipán con diferencia de oferta ($42.490 Responsables vs $42.590 Regla del 90). 19 turbantes esperan base 3049.",
  },
  {
    id: "drv_lady_genny_cat",
    folderPath: "LADY GENNY / Planillas express, CreadasExpress & PLANILLAS DUPLICADAS",
    brandId: "lady_genny",
    purpose: "15 plantillas base de categoría (Calcetines, Pijamas, Lencería...) + 260+ individuales FB-* y FB-L-*",
    fileCount: 280,
    modelsCount: 260,
    skusCount: 3200,
    abiziInCatalog: 2850,
    crazyInCatalog: 2850,
    ofertasInCatalog: 2850,
    stockActivePct: 89,
    lastCut: "2026-11-16 10:30",
    status: "Conciliado 3 tiendas",
    highlightNote: "Sincronizado con carpeta hermana STOCK LADY GENNY (18 cortes diarios stock_LG_23-09 a stock_LG_16-11.xlsx).",
  },
  {
    id: "drv_albalux_cat",
    folderPath: "ALBALUX / Plantillas listas, 3 Planillas Full & IMAGENES LISTAS (31 carpetas)",
    brandId: "albalux",
    purpose: "Línea Aseo y Hogar (Detergentes, Cloros, Ambientadores) + 31 subcarpetas de fotos por SKU",
    fileCount: 38,
    modelsCount: 31,
    skusCount: 185,
    abiziInCatalog: 154,
    crazyInCatalog: 154,
    ofertasInCatalog: 154,
    stockActivePct: 83,
    lastCut: "2026-09-15 16:00",
    status: "Conciliado 3 tiendas",
    highlightNote: "Códigos 145-3XX-XXX por litraje (500M a 20L) con RESPONSABLES_FB_ALBALUX y URL_ALBA_fotos.",
  },
];

export const FALABELLA_RESPONSABLES_SUMMARY: FalabellaResponsibleMetric[] = [
  {
    name: "Brandon Burgos",
    roleLabel: "Gestor · Falabella",
    brandsLabel: "Iberia 15 · Ripholia 35 · Ripholia 15",
    iberiaSkus: 584,
    ripholia35Skus: 755,
    ripholia15Skus: 640,
    totalAssignedSkus: 1979,
    modelsCount: 300,
    declaredTemplateCreated: 1816,
    declaredUploaded: 1772,
    observedAbizi: 1672,
    observedCrazy: 1672,
    observedOfertas: 1796,
    pendingPhotoOrBlock: 63,
    lastActivity: "2026-11-24 15:50",
    note: "Iberia: 540/584 en catálogo en las 3 tiendas + 44 sin foto. Ripholia 35: 64 modelos lote 3 verificados + 19 turbantes sin base 3049.",
  },
  {
    name: "Esteban",
    roleLabel: "Practicante · Falabella",
    brandsLabel: "Iberia 15 · Ripholia 35",
    iberiaSkus: 259,
    ripholia35Skus: 210,
    ripholia15Skus: 480,
    totalAssignedSkus: 949,
    modelsCount: 138,
    declaredTemplateCreated: 910,
    declaredUploaded: 890,
    observedAbizi: 890,
    observedCrazy: 875,
    observedOfertas: 882,
    pendingPhotoOrBlock: 14,
    lastActivity: "2026-11-24 12:18",
    note: "259 SKU asignados en Iberia Pack/Tripack con plantillas individuales y masivos en validación.",
  },
  {
    name: "Jans",
    roleLabel: "Practicante · Falabella",
    brandsLabel: "Iberia 15 · Ripholia 35",
    iberiaSkus: 252,
    ripholia35Skus: 195,
    ripholia15Skus: 460,
    totalAssignedSkus: 907,
    modelsCount: 132,
    declaredTemplateCreated: 885,
    declaredUploaded: 860,
    observedAbizi: 860,
    observedCrazy: 855,
    observedOfertas: 855,
    pendingPhotoOrBlock: 12,
    lastActivity: "2026-11-24 12:18",
    note: "252 SKU en Iberia 15; bloques de tripacks conciliados con ProductStock.",
  },
  {
    name: "Felipe",
    roleLabel: "Practicante · Falabella",
    brandsLabel: "Iberia 15 · Ripholia 15",
    iberiaSkus: 201,
    ripholia35Skus: 140,
    ripholia15Skus: 420,
    totalAssignedSkus: 761,
    modelsCount: 110,
    declaredTemplateCreated: 740,
    declaredUploaded: 720,
    observedAbizi: 720,
    observedCrazy: 715,
    observedOfertas: 718,
    pendingPhotoOrBlock: 9,
    lastActivity: "2026-11-24 12:18",
    note: "201 SKU en hoja maestra de Iberia 24/11.",
  },
  {
    name: "Samuel G",
    roleLabel: "Practicante · Falabella",
    brandsLabel: "Iberia 15 · Ripholia 35",
    iberiaSkus: 136,
    ripholia35Skus: 165,
    ripholia15Skus: 390,
    totalAssignedSkus: 691,
    modelsCount: 98,
    declaredTemplateCreated: 670,
    declaredUploaded: 655,
    observedAbizi: 655,
    observedCrazy: 650,
    observedOfertas: 655,
    pendingPhotoOrBlock: 8,
    lastActivity: "2026-11-24 12:18",
    note: "136 SKU asignados en Iberia Pack/Tripack.",
  },
  {
    name: "Nicolas A",
    roleLabel: "Practicante · Falabella",
    brandsLabel: "Iberia 15 · Ripholia 35",
    iberiaSkus: 124,
    ripholia35Skus: 150,
    ripholia15Skus: 370,
    totalAssignedSkus: 644,
    modelsCount: 92,
    declaredTemplateCreated: 625,
    declaredUploaded: 610,
    observedAbizi: 610,
    observedCrazy: 610,
    observedOfertas: 605,
    pendingPhotoOrBlock: 7,
    lastActivity: "2026-11-24 12:18",
    note: "124 SKU en Iberia 15.",
  },
  {
    name: "Jose",
    roleLabel: "Practicante · Falabella",
    brandsLabel: "Iberia 15 · Ripholia 15",
    iberiaSkus: 112,
    ripholia35Skus: 120,
    ripholia15Skus: 350,
    totalAssignedSkus: 582,
    modelsCount: 84,
    declaredTemplateCreated: 560,
    declaredUploaded: 548,
    observedAbizi: 548,
    observedCrazy: 548,
    observedOfertas: 548,
    pendingPhotoOrBlock: 6,
    lastActivity: "2026-11-24 12:18",
    note: "112 SKU en Iberia 15.",
  },
  {
    name: "Sebastian",
    roleLabel: "Practicante · Falabella",
    brandsLabel: "Iberia 15 · Ripholia 15",
    iberiaSkus: 106,
    ripholia35Skus: 110,
    ripholia15Skus: 340,
    totalAssignedSkus: 556,
    modelsCount: 80,
    declaredTemplateCreated: 540,
    declaredUploaded: 530,
    observedAbizi: 530,
    observedCrazy: 525,
    observedOfertas: 530,
    pendingPhotoOrBlock: 5,
    lastActivity: "2026-11-24 12:18",
    note: "106 SKU en Iberia 15.",
  },
  {
    name: "Diego",
    roleLabel: "Practicante · Falabella",
    brandsLabel: "Iberia 15 · Ripholia 15",
    iberiaSkus: 84,
    ripholia35Skus: 95,
    ripholia15Skus: 310,
    totalAssignedSkus: 489,
    modelsCount: 71,
    declaredTemplateCreated: 475,
    declaredUploaded: 468,
    observedAbizi: 468,
    observedCrazy: 468,
    observedOfertas: 468,
    pendingPhotoOrBlock: 4,
    lastActivity: "2026-11-24 12:18",
    note: "84 SKU en Iberia 15.",
  },
  {
    name: "Cesar",
    roleLabel: "Referencia Plantilla · Falabella",
    brandsLabel: "Iberia 15 · Ripholia 15",
    iberiaSkus: 7,
    ripholia35Skus: 85,
    ripholia15Skus: 320,
    totalAssignedSkus: 412,
    modelsCount: 58,
    declaredTemplateCreated: 412,
    declaredUploaded: 412,
    observedAbizi: 412,
    observedCrazy: 412,
    observedOfertas: 412,
    pendingPhotoOrBlock: 0,
    lastActivity: "2026-11-17 13:12",
    note: "Autor del pack ejemplo FB-10-NEG-100-AZUETN.xlsx (7 tallas, categoría 4, PackagePieces = 1).",
  },
];

export interface SellerCenterLiveSnapshot {
  accountEmail: string;
  observedAt: string;
  tierBadge: string;
  onTimeShippingPct: number;
  sellerCancellationPct: number;
  claimsPct: number;
  dailyOrderCapacity: number;
  grossSales30d: number;
  unitsSold30d: number;
  orders30d: number;
  visits30d: number;
  conversionRatePct: number;
  categoryBenchmarkConversionPct: number;
  avgTicketCLP: number;
  categoryRankLabel: string;
  catalogBreakdown: {
    totalSkus: number;
    publishedActiveSkus: number;
    nonSellableTotalSkus: number;
    nonSellableComplianceSkus: number;
    nonSellableStockZeroSkus: number;
    nonSellableMultimediaSkus: number;
    inReviewSkus: number;
  };
  topSellingProducts: Array<{
    rank: number;
    name: string;
    brand: string;
    activeSkusCount: number;
    category: string;
    growthAction: string;
  }>;
  urgentFindings: Array<{
    id: string;
    severity: "critical" | "warning" | "opportunity";
    title: string;
    detail: string;
    action: string;
  }>;
  apiAutomationEndpoints: Array<{
    action: string;
    category: "Catálogo & Fotos" | "Stock & Precios" | "Órdenes & Ventas" | "Feeds & Webhooks";
    purpose: string;
    replacesManualStep: string;
  }>;
}

export const ABIZI_SELLER_CENTER_LIVE: SellerCenterLiveSnapshot = {
  accountEmail: "brandonburgos289+abizi@gmail.com",
  observedAt: "2026-11-24 18:40",
  tierBadge: "F.plus+ · 5 Estrellas",
  onTimeShippingPct: 100,
  sellerCancellationPct: 0,
  claimsPct: 0,
  dailyOrderCapacity: 1000,
  grossSales30d: 572820,
  unitsSold30d: 47,
  orders30d: 40,
  visits30d: 6422,
  conversionRatePct: 0.62,
  categoryBenchmarkConversionPct: 5.1,
  avgTicketCLP: 14321,
  categoryRankLabel: "#110 de 285 Sellers en Vestuario Mujer (Lady Genny #120)",
  catalogBreakdown: {
    totalSkus: 16741,
    publishedActiveSkus: 4920,
    nonSellableTotalSkus: 5875,
    nonSellableComplianceSkus: 5867,
    nonSellableStockZeroSkus: 5977,
    nonSellableMultimediaSkus: 152,
    inReviewSkus: 5,
  },
  topSellingProducts: [
    {
      rank: 1,
      name: "ENAGUA MUJER E-105 SATIN",
      brand: "LADY GENNY",
      activeSkusCount: 15,
      category: "Vestuario Mujer · Lencería",
      growthAction: "Activar Oportunidad Única CMR (+36% ventas) para Black Friday (27 nov)",
    },
    {
      rank: 2,
      name: "Sosten Microfibra Con Soft Flex",
      brand: "LADY GENNY",
      activeSkusCount: 5,
      category: "Sujetadores / Sostenes (38,9% de la categoría)",
      growthAction: "Subcategoría #1 en Falabella (benchmark 5,1% conv.) · Patrocinar CPC",
    },
    {
      rank: 3,
      name: "COLALESS HILO DENTAL MUJER C-49 MICROFIBRA",
      brand: "LADY GENNY",
      activeSkusCount: 3,
      category: "Vestuario Mujer · Ropa Interior",
      growthAction: "Configurar promo 'Lleva más, paga menos' (Pack x3)",
    },
    {
      rank: 4,
      name: "Babydoll Mujer K-433 Encaje & Malla",
      brand: "LADY GENNY",
      activeSkusCount: 5,
      category: "Vestuario Mujer · Lencería",
      growthAction: "Destacar en campaña Navidad (25 dic) y Oportunidad Única",
    },
    {
      rank: 5,
      name: "Bata Manga Corta Suave Y Ligera",
      brand: "LADY GENNY",
      activeSkusCount: 4,
      category: "Vestuario Mujer · Batas",
      growthAction: "Cruzar stock con stock_LG_16-11.xlsx para asegurar todas las tallas",
    },
  ],
  urgentFindings: [
    {
      id: "uf_compliance_iberia",
      severity: "critical",
      title: "540 SKUs Iberia del 17/11 despublicados por 'Compliance: Marca Errada'",
      detail:
        "En Abizi los 540 SKUs del 17/11 tienen Stock 50, pero figuran en 'No vendibles → Compliance (5.867)' porque el título incluye 'Iberia' ('Tripack Alpargatas Iberia...'). En cambio, el lote subido hoy 24/11 sin 'Iberia' en el título ('Tripack Alpargata Negro...') quedó Vendible ✓ y Publicado ON con 93 puntos.",
      action:
        "Usar plantilla 'Actualizar productos' retirando 'Iberia' del campo Nombre (o homologar marca autorizada) para destrabar los 540 SKUs de inmediato.",
    },
    {
      id: "uf_multimedia_152",
      severity: "warning",
      title: "152 SKUs bloqueados en 'No vendibles → Multimedia' (incluye fallos Media 400)",
      detail:
        "Los SKUs cuyo feed arrojó 'Media upload failed (status code 400)' sí se crean en ProductStock, pero quedan con 'Imágenes: Pendiente' y no pueden venderse hasta cargarles la foto.",
      action:
        "Subir plantilla 'Actualización de Imágenes' en lotes chicos (~50 SKUs) o inyectar las URLs vía endpoint API ProductImage.",
    },
    {
      id: "uf_stock_batches",
      severity: "warning",
      title: "Cargas de Stock > 5.000 filas fallan; lotes de ~900 filas pasan 100% Exitosos",
      detail:
        "Hoy a las 13:29 el archivo Abizi.csv de 16.727 filas falló (2.007 errores), mientras que a las 16:34 los 5 archivos divididos (parte1de5..5de5, 4.579 SKUs) y los 16 archivos individuales de 6–7 SKUs pasaron 100% Exitosos.",
      action:
        "Dividir siempre actualizaciones masivas de stock/precios en bloques de 500 a 1.000 SKUs.",
    },
    {
      id: "uf_return_tomorrow",
      severity: "critical",
      title: "1 Devolución pendiente con plazo límite mañana 25/11/2026",
      detail:
        "En Órdenes → Devoluciones (/order/return) figura la Orden #3257960483 (SKU L-K-427-BLA-XL) en 'Mis pendientes: 1' con vencimiento el 25/11/2026.",
      action: "Revisar y responder la devolución #3257960483 hoy para proteger las 5 estrellas F.plus+.",
    },
    {
      id: "uf_black_friday",
      severity: "opportunity",
      title: "0 Promociones activas a 3 días de Black Friday (27 nov) y Navidad (25 dic)",
      detail:
        "La tienda tiene reputación perfecta F.plus+ (100% envíos a tiempo) y 6.422 visitas/mes, pero 0,62% de conversión (vs 5,1% del líder) y 0 promociones activas en /retail-services/vas/promotions.",
      action:
        "Activar 'Oportunidad única' (+36% ventas) y 'Lleva más, paga menos' en los Top 5 de Lady Genny y Tripacks Iberia publicados.",
    },
  ],
  apiAutomationEndpoints: [
    {
      action: "ProductImage",
      category: "Catálogo & Fotos",
      purpose: "Reintenta y asocia las URLs de imágenes por SellerSku directamente vía API.",
      replacesManualStep: "Corrige automáticamente los 371/387 errores 'Media upload failed (400)' sin subir Excel.",
    },
    {
      action: "GetQcStatus & GetContentScore",
      category: "Catálogo & Fotos",
      purpose: "Consulta qué SKUs están rechazados por Compliance ('Marca Errada') y su puntaje 0–100.",
      replacesManualStep: "Detecta al instante por qué un SKU en ProductStock figura como 'No vendible'.",
    },
    {
      action: "UpdateStock & FetchStock",
      category: "Stock & Precios",
      purpose: "Actualiza el inventario de Bodega_envio_01 en lotes atómicos en las 3 cuentas (+abizi, +crazy, +ofertas).",
      replacesManualStep: "Reemplaza subir manualmente stock_LG_DD-MM.xlsx y corrige los bloques con Stock 0.",
    },
    {
      action: "ProductUpdate",
      category: "Stock & Precios",
      purpose: "Actualiza PriceFalabella, SalePriceFalabella (Regla del 90), vigencias y nombres de producto.",
      replacesManualStep: "Automatiza los archivos 3_CARGA, 4_CARGA y la corrección de títulos sin 'Iberia'.",
    },
    {
      action: "FeedStatus & FeedList",
      category: "Feeds & Webhooks",
      purpose: "Monitorea el progreso de cada carga masiva y descarga el reporte de errores por fila.",
      replacesManualStep: "Evita esperar manualmente en /product/import/step-three.",
    },
    {
      action: "GetOrders & CreateWebhook",
      category: "Órdenes & Ventas",
      purpose: "Recibe cada venta en tiempo real y descuenta el stock compartido en las otras tiendas.",
      replacesManualStep: "Unifica el stock de la bodega entre Abizi, Crazy Family, Ofertas y Mercado Libre.",
    },
  ],
};

export const INITIAL_PRODUCT_STOCK_ROWS: ProductStockRow[] = [
  {
    id: "ps_ib_1",
    excelRow: 117,
    brandId: "iberia_15",
    brandLabel: "Alpargatas Iberia 15",
    driveFolder: "Alpargatas / Planillas masivas / Piloto 69 SKU",
    batchFile: "ABIZI_IBERIA_TRIPACK_PILOTO_69_SKU.xlsx",
    parentSku: "10-NEG-100-AZUETN-80-1",
    sellerSku: "10-NEG-34 - 100-AZUETN-34 - 80-1-TER-34",
    name: "Tripack Alpargatas Iberia de Lona Negra, Étnico Azul y Terracota",
    size: "34",
    ean13: "6285753435536",
    responsible: "Brandon",
    normalPrice: 27790,
    packagePieces: 1,
    hasMainPhoto: true,
    diagnostic: "warn_media400",
    diagnosticNote: "En catálogo con Stock 50 en las 3 tiendas. En Crazy y Ofertas reportó Media upload failed (400): verificar imagen activa en Seller Center.",
    stores: {
      abizi: { inCatalog: true, shopSku: "160177044", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      crazy: { inCatalog: true, shopSku: "160506110", quantity: 50, declaredStatus: "Subida", feedAlert: "Media 400" },
      ofertas: { inCatalog: true, shopSku: "160501890", quantity: 50, declaredStatus: "Subida", feedAlert: "Media 400" },
    },
  },
  {
    id: "ps_ib_2",
    excelRow: 121,
    brandId: "iberia_15",
    brandLabel: "Alpargatas Iberia 15",
    driveFolder: "Alpargatas / Planillas masivas / Piloto 69 SKU",
    batchFile: "ABIZI_IBERIA_TRIPACK_PILOTO_69_SKU.xlsx",
    parentSku: "10-NEG-100-AZUETN-80-1",
    sellerSku: "10-NEG-38 - 100-AZUETN-38 - 80-1-TER-38",
    name: "Tripack Alpargatas Iberia de Lona Negra, Étnico Azul y Terracota",
    size: "38",
    ean13: "4918273645128",
    responsible: "Brandon",
    normalPrice: 27790,
    packagePieces: 1,
    hasMainPhoto: true,
    diagnostic: "ok_stock50",
    diagnosticNote: "Creado sin errores con ShopSku y Stock = 50 en Abizi, Crazy Family y Ofertas Imperdibles.",
    stores: {
      abizi: { inCatalog: true, shopSku: "160177040", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      crazy: { inCatalog: true, shopSku: "160506114", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      ofertas: { inCatalog: true, shopSku: "160501894", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
    },
  },
  {
    id: "ps_ib_3",
    excelRow: 370,
    brandId: "iberia_15",
    brandLabel: "Alpargatas Iberia 15",
    driveFolder: "Alpargatas / Planillas masivas / Restantes 471 SKU",
    batchFile: "ABIZI_IBERIA_TRIPACK_RESTANTES_471_SKU.xlsx",
    parentSku: "10-NEG-110-JAC-70-ANIPRI",
    sellerSku: "10-NEG-34 - 110-JAC-34 - 70-ANIPRI-34",
    name: "Tripack Alpargatas Iberia de Lona Negra, Jacarandá y Animal Print",
    size: "34",
    ean13: "7382910456123",
    responsible: "Brandon",
    normalPrice: 28190,
    packagePieces: 1,
    hasMainPhoto: true,
    diagnostic: "warn_stock0",
    diagnosticNote: "Bloque ítems #21–40 en Abizi: figura en catálogo con ShopSku 160198500 pero QuantityFalabella = 0. En Crazy y Ofertas tiene Stock = 50.",
    stores: {
      abizi: { inCatalog: true, shopSku: "160198500", quantity: 0, declaredStatus: "Subida", feedAlert: "Ninguna" },
      crazy: { inCatalog: true, shopSku: "160506812", quantity: 50, declaredStatus: "Subida", feedAlert: "Media 400" },
      ofertas: { inCatalog: true, shopSku: "160502590", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
    },
  },
  {
    id: "ps_ib_4",
    excelRow: 390,
    brandId: "iberia_15",
    brandLabel: "Alpargatas Iberia 15",
    driveFolder: "Alpargatas / Planillas masivas / Restantes 471 SKU",
    batchFile: "ABIZI_IBERIA_TRIPACK_RESTANTES_471_SKU.xlsx",
    parentSku: "10-NEG-110-JAC-80-1",
    sellerSku: "10-NEG-35 - 110-JAC-35 - 80-1-TER-35",
    name: "Tripack Alpargatas Iberia de Lona Negra, Jacarandá y Terracota",
    size: "35",
    ean13: "5829103746519",
    responsible: "Brandon",
    normalPrice: 27790,
    packagePieces: 1,
    hasMainPhoto: true,
    diagnostic: "warn_stock0",
    diagnosticNote: "Bloque ítems #41–80 en Ofertas: figura con ShopSku 160502630 pero QuantityFalabella = 0 (49 SKU en este estado en Ofertas).",
    stores: {
      abizi: { inCatalog: true, shopSku: "160198520", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      crazy: { inCatalog: true, shopSku: "160506840", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      ofertas: { inCatalog: true, shopSku: "160502630", quantity: 0, declaredStatus: "Subida", feedAlert: "Ninguna" },
    },
  },
  {
    id: "ps_ib_5",
    excelRow: 404,
    brandId: "iberia_15",
    brandLabel: "Alpargatas Iberia 15",
    driveFolder: "Alpargatas / Planillas masivas / Restantes 471 SKU",
    batchFile: "ABIZI_IBERIA_TRIPACK_RESTANTES_471_SKU.xlsx",
    parentSku: "10-NEG-110-JAC-80-3",
    sellerSku: "10-NEG-35 - 110-JAC-35 - 80-3-TUR-35",
    name: "Tripack Alpargatas Iberia de Lona Negra, Jacarandá y Turquesa",
    size: "35",
    ean13: "6192837465102",
    responsible: "Brandon",
    normalPrice: 27790,
    packagePieces: 1,
    hasMainPhoto: true,
    diagnostic: "err_empty_shopsku",
    diagnosticNote: "En Ofertas aparece el SellerSku pero con ShopSku vacío y stock vacío (6 tallas 35–40 de 10-NEG-110-JAC-80-3 en cola de indexación).",
    stores: {
      abizi: { inCatalog: true, shopSku: "160198541", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      crazy: { inCatalog: true, shopSku: "160506865", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      ofertas: { inCatalog: true, shopSku: "", quantity: null, declaredStatus: "Subida", feedAlert: "Ninguna" },
    },
  },
  {
    id: "ps_ib_6",
    excelRow: 494,
    brandId: "iberia_15",
    brandLabel: "Alpargatas Iberia 15",
    driveFolder: "Alpargatas / Planillas masivas / Restantes 471 SKU",
    batchFile: "ABIZI_IBERIA_TRIPACK_RESTANTES_471_SKU.xlsx",
    parentSku: "10-NEG-15-ROJ-68-VERPET",
    sellerSku: "10-NEG-35 - 15-ROJ-35 - 68-VERPET-35",
    name: "Tripack Alpargatas Iberia de Lona Negra, Roja y Verde Petróleo",
    size: "35",
    ean13: "7492018374651",
    responsible: "Brandon",
    normalPrice: 27790,
    packagePieces: 1,
    hasMainPhoto: true,
    diagnostic: "err_empty_shopsku",
    diagnosticNote: "Bloque ítems #141–160: en Crazy tiene ShopSku vacío y stock vacío (5 tallas 35–39); en Ofertas tiene ShopSku pero Stock = 0.",
    stores: {
      abizi: { inCatalog: true, shopSku: "160198630", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      crazy: { inCatalog: true, shopSku: "", quantity: null, declaredStatus: "Subida", feedAlert: "Ninguna" },
      ofertas: { inCatalog: true, shopSku: "160502741", quantity: 0, declaredStatus: "Subida", feedAlert: "Ninguna" },
    },
  },
  {
    id: "ps_ib_7",
    excelRow: 500,
    brandId: "iberia_15",
    brandLabel: "Alpargatas Iberia 15",
    driveFolder: "Alpargatas / Planillas masivas / Restantes 471 SKU",
    batchFile: "ABIZI_IBERIA_TRIPACK_RESTANTES_471_SKU.xlsx",
    parentSku: "10-NEG-15-ROJ-70-ANIPRI",
    sellerSku: "10-NEG-35 - 15-ROJ-35 - 70-ANIPRI-35",
    name: "Tripack Alpargatas Iberia de Lona Negra, Roja y Animal Print",
    size: "35",
    ean13: "8391029384756",
    responsible: "Brandon",
    normalPrice: 28190,
    packagePieces: 1,
    hasMainPhoto: true,
    diagnostic: "err_empty_shopsku",
    diagnosticNote: "Bloque ítems #141–160: en Ofertas tiene ShopSku vacío (5 tallas 35–39) y en Crazy figura con ShopSku 160507130 pero Stock = 0.",
    stores: {
      abizi: { inCatalog: true, shopSku: "160198639", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      crazy: { inCatalog: true, shopSku: "160507130", quantity: 0, declaredStatus: "Subida", feedAlert: "Ninguna" },
      ofertas: { inCatalog: true, shopSku: "", quantity: null, declaredStatus: "Subida", feedAlert: "Ninguna" },
    },
  },
  {
    id: "ps_ib_8",
    excelRow: 847,
    brandId: "iberia_15",
    brandLabel: "Alpargatas Iberia 15",
    driveFolder: "Alpargatas / Planillas masivas / Restantes 471 SKU",
    batchFile: "ABIZI_IBERIA_TRIPACK_RESTANTES_471_SKU.xlsx",
    parentSku: "10-NEG-30-CRU-5-AZU",
    sellerSku: "10-NEG-39 - 30-CRU-39 - 5-AZU-39",
    name: "Tripack Alpargatas Iberia de Lona Negra, Crudo y Azul",
    size: "39",
    ean13: "2515194315970",
    responsible: "Brandon",
    normalPrice: 29090,
    packagePieces: 1,
    hasMainPhoto: true,
    diagnostic: "warn_media400",
    diagnosticNote: "Ítem #465: reportó auto-colisión 'Product Identifier already in use' en Ofertas y UNEX en Crazy, pero quedó creado con Stock 50 en las 3 tiendas.",
    stores: {
      abizi: { inCatalog: true, shopSku: "160198988", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      crazy: { inCatalog: true, shopSku: "160507412", quantity: 50, declaredStatus: "Subida", feedAlert: "Media 400 + UNEX" },
      ofertas: { inCatalog: true, shopSku: "160503115", quantity: 50, declaredStatus: "Subida", feedAlert: "EAN en uso (auto)" },
    },
  },
  {
    id: "ps_ib_9",
    excelRow: 410,
    brandId: "iberia_15",
    brandLabel: "Alpargatas Iberia 15",
    driveFolder: "Alpargatas / Planillas pendientes de foto",
    batchFile: "FB-10-NEG-15-ROJ.xlsx",
    parentSku: "10-NEG-15-ROJ",
    sellerSku: "10-NEG-34 - 15-ROJ-34",
    name: "Pack 2 Alpargatas Iberia de Lona Negra y Roja",
    size: "34",
    ean13: "3918273645019",
    responsible: "Brandon",
    normalPrice: 19990,
    packagePieces: 1,
    hasMainPhoto: false,
    diagnostic: "missing_photo",
    diagnosticNote: "Pack 1 de 4 sin foto principal (filas 410–418, 9 variantes tallas 34–42). Planilla individual lista; falta URL en maestro de Fotos.",
    stores: {
      abizi: { inCatalog: false, shopSku: "", quantity: null, declaredStatus: "En Espera", feedAlert: "Ninguna" },
      crazy: { inCatalog: false, shopSku: "", quantity: null, declaredStatus: "En Espera", feedAlert: "Ninguna" },
      ofertas: { inCatalog: false, shopSku: "", quantity: null, declaredStatus: "En Espera", feedAlert: "Ninguna" },
    },
  },
  {
    id: "ps_ib_10",
    excelRow: 550,
    brandId: "iberia_15",
    brandLabel: "Alpargatas Iberia 15",
    driveFolder: "Alpargatas / Planillas pendientes de foto",
    batchFile: "FB-10-NEG-20-MEZ.xlsx",
    parentSku: "10-NEG-20-MEZ",
    sellerSku: "10-NEG-34 - 20-MEZ-34",
    name: "Pack 2 Alpargatas Iberia de Lona Negra y Mezclilla",
    size: "34",
    ean13: "3918273645026",
    responsible: "Brandon",
    normalPrice: 19990,
    packagePieces: 1,
    hasMainPhoto: false,
    diagnostic: "missing_photo",
    diagnosticNote: "Pack 2 de 4 sin foto principal (filas 550–560, 11 variantes tallas 34–44). Planilla individual lista en carpeta pendientes.",
    stores: {
      abizi: { inCatalog: false, shopSku: "", quantity: null, declaredStatus: "En Espera", feedAlert: "Ninguna" },
      crazy: { inCatalog: false, shopSku: "", quantity: null, declaredStatus: "En Espera", feedAlert: "Ninguna" },
      ofertas: { inCatalog: false, shopSku: "", quantity: null, declaredStatus: "En Espera", feedAlert: "Ninguna" },
    },
  },
  {
    id: "ps_ib_11",
    excelRow: 688,
    brandId: "iberia_15",
    brandLabel: "Alpargatas Iberia 15",
    driveFolder: "Alpargatas / Planillas pendientes de foto",
    batchFile: "FB-10-NEG-25-1.xlsx",
    parentSku: "10-NEG-25-1",
    sellerSku: "10-NEG-34 - 25-1-NEGGOM-34",
    name: "Pack 2 Alpargatas Iberia de Lona Negra y Negra con Refuerzo de Goma",
    size: "34",
    ean13: "3918273645033",
    responsible: "Brandon",
    normalPrice: 20490,
    packagePieces: 1,
    hasMainPhoto: false,
    diagnostic: "missing_photo",
    diagnosticNote: "Pack 3 de 4 sin foto principal (filas 688–696, 9 variantes tallas 34–42). Planilla individual lista en carpeta pendientes.",
    stores: {
      abizi: { inCatalog: false, shopSku: "", quantity: null, declaredStatus: "En Espera", feedAlert: "Ninguna" },
      crazy: { inCatalog: false, shopSku: "", quantity: null, declaredStatus: "En Espera", feedAlert: "Ninguna" },
      ofertas: { inCatalog: false, shopSku: "", quantity: null, declaredStatus: "En Espera", feedAlert: "Ninguna" },
    },
  },
  {
    id: "ps_ib_12",
    excelRow: 810,
    brandId: "iberia_15",
    brandLabel: "Alpargatas Iberia 15",
    driveFolder: "Alpargatas / Planillas pendientes de foto",
    batchFile: "FB-10-NEG-30-CRU.xlsx",
    parentSku: "10-NEG-30-CRU",
    sellerSku: "10-NEG-30 - 30-CRU-30",
    name: "Pack 2 Alpargatas Iberia de Lona Negra y Crudo",
    size: "30",
    ean13: "3918273645040",
    responsible: "Brandon",
    normalPrice: 18990,
    packagePieces: 1,
    hasMainPhoto: false,
    diagnostic: "missing_photo",
    diagnosticNote: "Pack 4 de 4 sin foto principal (filas 810–824, 15 variantes tallas 30–44). Suma total ausente en las 3 tiendas: 44 SKU.",
    stores: {
      abizi: { inCatalog: false, shopSku: "", quantity: null, declaredStatus: "En Espera", feedAlert: "Ninguna" },
      crazy: { inCatalog: false, shopSku: "", quantity: null, declaredStatus: "En Espera", feedAlert: "Ninguna" },
      ofertas: { inCatalog: false, shopSku: "", quantity: null, declaredStatus: "En Espera", feedAlert: "Ninguna" },
    },
  },
  {
    id: "ps_rip15_1",
    excelRow: 18,
    brandId: "ripholia_15",
    brandLabel: "Ripholia Precio 15",
    driveFolder: "PRACTICA / Datos / Actualizaciones Masivas",
    batchFile: "COMPARATIVO_3_TIENDAS_PRECIO15.xlsx",
    parentSku: "RIP-200-3",
    sellerSku: "RIP-200-3-M",
    name: "Polerón Médico Clínico Ripholia Polar Cierre Completo Unisex",
    size: "M",
    ean13: "7801928374650",
    responsible: "Brandon",
    normalPrice: 32990,
    packagePieces: 1,
    hasMainPhoto: true,
    diagnostic: "ok_stock50",
    diagnosticNote: "Conciliado en las 3 tiendas con oferta 10% Regla del 90 ($29.690) y vigencia completa.",
    stores: {
      abizi: { inCatalog: true, shopSku: "148291001", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      crazy: { inCatalog: true, shopSku: "149102341", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      ofertas: { inCatalog: true, shopSku: "147991210", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
    },
  },
  {
    id: "ps_rip35_1",
    excelRow: 610,
    brandId: "ripholia_35",
    brandLabel: "Ripholia Precio 35",
    driveFolder: "PRACTICA / Trabajos Realizados / Precio 35 / Masivos Lote 3",
    batchFile: "FB-L-RIP-TULIPAN-MASIVO.xlsx",
    parentSku: "L-RIP-TUL-101",
    sellerSku: "RIP-TUL-101-S",
    name: "Delantal Clínico Ripholia Modelo Tulipán Escote V Antifluido",
    size: "S",
    ean13: "7809182736451",
    responsible: "Brandon",
    normalPrice: 49990,
    packagePieces: 1,
    hasMainPhoto: true,
    diagnostic: "ok_stock50",
    diagnosticNote: "Lote 3 verificado localmente. Revisar criterio de oferta Tulipán: Responsables declara $42.490 vs Regla del 90 (15%) = $42.590.",
    stores: {
      abizi: { inCatalog: true, shopSku: "159812300", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      crazy: { inCatalog: true, shopSku: "159912450", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      ofertas: { inCatalog: true, shopSku: "159701120", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
    },
  },
  {
    id: "ps_lg_1",
    excelRow: 12,
    brandId: "lady_genny",
    brandLabel: "Lady Genny",
    driveFolder: "LADY GENNY / PLANILLAS DUPLICADAS",
    batchFile: "FB-L-S-104.xlsx · stock_LG_16-11.xlsx",
    parentSku: "L-S-104",
    sellerSku: "LG-S-104-M",
    name: "Conjunto Pijama Algodón Lady Genny Línea Suave Talla M",
    size: "M",
    ean13: "7804910293841",
    responsible: "Cesar Ortiz",
    normalPrice: 24990,
    packagePieces: 1,
    hasMainPhoto: true,
    diagnostic: "ok_stock50",
    diagnosticNote: "Sincronizado con corte diario STOCK LADY GENNY (stock_LG_16-11.xlsx) en las 3 cuentas.",
    stores: {
      abizi: { inCatalog: true, shopSku: "145901120", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      crazy: { inCatalog: true, shopSku: "146201890", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      ofertas: { inCatalog: true, shopSku: "145112004", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
    },
  },
  {
    id: "ps_alba_1",
    excelRow: 5,
    brandId: "albalux",
    brandLabel: "Albalux",
    driveFolder: "ALBALUX / Plantillas listas",
    batchFile: "FB-145-304-496-CLO-900C.xlsx",
    parentSku: "145-304-496-CLO",
    sellerSku: "145-304-496-CLO-900C",
    name: "Cloro Gel Concentrado Albalux Limpieza Profunda 900cc",
    size: "900cc",
    ean13: "7805192837462",
    responsible: "Cesar Ortiz",
    normalPrice: 12990,
    packagePieces: 1,
    hasMainPhoto: true,
    diagnostic: "ok_stock50",
    diagnosticNote: "Creado con plantilla planilla-cloros-full.xlsx y fotos de IMAGENES LISTAS (31 carpetas SKU).",
    stores: {
      abizi: { inCatalog: true, shopSku: "151009210", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      crazy: { inCatalog: true, shopSku: "151409880", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
      ofertas: { inCatalog: true, shopSku: "150998120", quantity: 50, declaredStatus: "Subida", feedAlert: "Ninguna" },
    },
  },
];

export const INITIAL_PRICE_AUDIT_ROWS: PriceUpdateAuditRow[] = [
  {
    id: "pr_1",
    brandId: "iberia_15",
    brandLabel: "Alpargatas Iberia 15",
    campaignLabel: "Iberia Pack & Tripack · Precio Normal",
    storeId: "abizi",
    storeName: "ABIZI",
    parentSku: "10-NEG-100-AZUETN-80-1",
    sellerSku: "10-NEG-34 - 100-AZUETN-34 - 80-1-TER-34",
    shopSku: "160177044",
    name: "Tripack Alpargatas Iberia de Lona Negra, Étnico Azul y Terracota (T34)",
    responsible: "Brandon",
    masterNormalPrice: 27790,
    storeNormalPrice: 27790,
    discountPct: 10,
    expectedSalePriceRule90: calculateRule90SalePrice(27790, 10),
    declaredSalePriceResponsables: null,
    storeSalePrice: null,
    saleStartDate: "—",
    saleEndDate: "—",
    bucket: "ok",
    targetFileLabel: "2_REVISION · OK (Piloto sin oferta activa)",
    auditNote: "PriceFalabella coincide con 'Precio Final Redondeo' ($27.790). Si se activa campaña 10%, oferta Regla del 90 = $25.090.",
  },
  {
    id: "pr_2",
    brandId: "iberia_15",
    brandLabel: "Alpargatas Iberia 15",
    campaignLabel: "Iberia Pack & Tripack · Precio por Talla",
    storeId: "crazy",
    storeName: "CRAZY FAMILY",
    parentSku: "10-NEG-30-CRU-5-AZU",
    sellerSku: "10-NEG-42 - 30-CRU-42 - 5-AZU-42",
    shopSku: "160507415",
    name: "Tripack Alpargatas Iberia de Lona Negra, Crudo y Azul (T42)",
    responsible: "Brandon",
    masterNormalPrice: 29090,
    storeNormalPrice: 29090,
    discountPct: 10,
    expectedSalePriceRule90: calculateRule90SalePrice(29090, 10),
    declaredSalePriceResponsables: null,
    storeSalePrice: null,
    saleStartDate: "—",
    saleEndDate: "—",
    bucket: "ok",
    targetFileLabel: "2_REVISION · OK (Talla grande $29.090)",
    auditNote: "Uno de los 23 modelos donde el precio normal sube por talla ($29.090). Si se aplica 10%, Regla del 90 = $26.190.",
  },
  {
    id: "pr_3",
    brandId: "ripholia_35",
    brandLabel: "Ripholia Precio 35",
    campaignLabel: "Campaña Precio 35 · Oferta 15%",
    storeId: "abizi",
    storeName: "ABIZI",
    parentSku: "L-RIP-TUL-101",
    sellerSku: "RIP-TUL-101-M",
    shopSku: "159812301",
    name: "Delantal Clínico Ripholia Tulipán Escote V (119 variantes)",
    responsible: "Brandon",
    masterNormalPrice: 49990,
    storeNormalPrice: 49990,
    discountPct: 15,
    expectedSalePriceRule90: calculateRule90SalePrice(49990, 15),
    declaredSalePriceResponsables: 42490,
    storeSalePrice: 42490,
    saleStartDate: "2026-10-01 00:00:00",
    saleEndDate: "2026-10-31 23:59:59",
    bucket: "archivo_3_mal_redondeo",
    targetFileLabel: "3_CARGA_ABIZI_falta_o_mal_la_oferta",
    auditNote: "Discrepancia documentada en 119 variantes Tulipán: Responsables indica $42.490 ($49.990 × 0,85 = 42.491,5) y la Regla del 90 hacia arriba da $42.590.",
  },
  {
    id: "pr_4",
    brandId: "ripholia_35",
    brandLabel: "Ripholia Precio 35",
    campaignLabel: "Campaña Precio 35 · Oferta 15%",
    storeId: "ofertas",
    storeName: "OFERTAS IMPERDIBLES",
    parentSku: "L-RIP-200-5",
    sellerSku: "RIP-200-5-L",
    shopSku: "159701045",
    name: "Polerón Clínico Ripholia L-RIP-200-5 Talla L",
    responsible: "Brandon",
    masterNormalPrice: 49490,
    storeNormalPrice: 49490,
    discountPct: 15,
    expectedSalePriceRule90: calculateRule90SalePrice(49490, 15),
    declaredSalePriceResponsables: 42090,
    storeSalePrice: 42090,
    saleStartDate: "2026-10-01 00:00:00",
    saleEndDate: "2026-10-31 23:59:59",
    bucket: "ok",
    targetFileLabel: "2_REVISION · OK ($49.490 → $42.090)",
    auditNote: "$49.490 × 0,85 = 42.066,5 → siguiente terminado en 90 = $42.090. Coincide en Precios 35, Responsables y tienda.",
  },
  {
    id: "pr_5",
    brandId: "ripholia_15",
    brandLabel: "Ripholia Precio 15",
    campaignLabel: "Campaña Precio 15 · Oferta 10%",
    storeId: "crazy",
    storeName: "CRAZY FAMILY",
    parentSku: "RIP-569-2",
    sellerSku: "RIP-569-2-XL",
    shopSku: "149104812",
    name: "Jogger Clínico Ripholia Antifluido Talla XL",
    responsible: "Valentina Soto",
    masterNormalPrice: 34990,
    storeNormalPrice: 34990,
    discountPct: 10,
    expectedSalePriceRule90: calculateRule90SalePrice(34990, 10),
    declaredSalePriceResponsables: 31490,
    storeSalePrice: null,
    saleStartDate: "—",
    saleEndDate: "—",
    bucket: "archivo_3_sin_oferta",
    targetFileLabel: "3_CARGA_CRAZY_falta_o_mal_la_oferta",
    auditNote: "Precio normal correcto ($34.990) pero sin SalePriceFalabella cargado en Crazy. Debe subir con ShopSku 149104812 a $31.490.",
  },
  {
    id: "pr_6",
    brandId: "ripholia_15",
    brandLabel: "Ripholia Precio 15",
    campaignLabel: "Campaña Precio 15 · Oferta 10%",
    storeId: "abizi",
    storeName: "ABIZI",
    parentSku: "RIP-799-4",
    sellerSku: "RIP-799-4-M",
    shopSku: "148295310",
    name: "Chaqueta Clínica Ripholia Cierre Frontal Talla M",
    responsible: "Matías Silva",
    masterNormalPrice: 36990,
    storeNormalPrice: 36990,
    discountPct: 10,
    expectedSalePriceRule90: calculateRule90SalePrice(36990, 10),
    declaredSalePriceResponsables: 33290,
    storeSalePrice: 33290,
    saleStartDate: "2026-10-01 00:00:00",
    saleEndDate: "2026-10-31 00:00:00",
    bucket: "archivo_4_fecha_fin",
    targetFileLabel: "4_CARGA_ABIZI_solo_corrige_fecha_fin",
    auditNote: "Oferta bien calculada ($33.290), pero SaleEndDateFalabella termina a las 00:00:00 del último día en vez de 23:59:59.",
  },
  {
    id: "pr_7",
    brandId: "ripholia_15",
    brandLabel: "Ripholia Precio 15",
    campaignLabel: "Campaña Precio 15 · Oferta 10%",
    storeId: "crazy",
    storeName: "CRAZY FAMILY",
    parentSku: "RIP-ROMA-10",
    sellerSku: "RIP-ROMA-10-S",
    shopSku: "149108901",
    name: "Pantalón Clínico Ripholia Modelo Roma Talla S",
    responsible: "Lucas Herrera",
    masterNormalPrice: 31990,
    storeNormalPrice: 29990,
    discountPct: 10,
    expectedSalePriceRule90: calculateRule90SalePrice(31990, 10),
    declaredSalePriceResponsables: 28790,
    storeSalePrice: 26990,
    saleStartDate: "2026-10-01 00:00:00",
    saleEndDate: "2026-10-31 23:59:59",
    bucket: "archivo_5_discrepancia_normal",
    targetFileLabel: "5_DISCREPANCIA_CRAZY_APROBAR",
    auditNote: "El precio normal publicado en tienda ($29.990) difiere de Precios 15 ($31.990). Requiere aprobación antes de subir archivo 5.",
  },
  {
    id: "pr_8",
    brandId: "lady_genny",
    brandLabel: "Lady Genny",
    campaignLabel: "Lady Genny · Planillas Duplicadas",
    storeId: "ofertas",
    storeName: "OFERTAS IMPERDIBLES",
    parentSku: "L-S-104",
    sellerSku: "LG-S-104-M",
    shopSku: "145112004",
    name: "Conjunto Pijama Algodón Lady Genny Línea Suave Talla M",
    responsible: "Cesar Ortiz",
    masterNormalPrice: 24990,
    storeNormalPrice: 24990,
    discountPct: 10,
    expectedSalePriceRule90: calculateRule90SalePrice(24990, 10),
    declaredSalePriceResponsables: 22490,
    storeSalePrice: 22490,
    saleStartDate: "2026-11-01 00:00:00",
    saleEndDate: "2026-11-30 23:59:59",
    bucket: "ok",
    targetFileLabel: "2_REVISION · OK",
    auditNote: "Conciliado con RESPONSABLES_FALABELLA.xlsx y corte stock_LG_16-11.xlsx.",
  },
  {
    id: "pr_9",
    brandId: "albalux",
    brandLabel: "Albalux",
    campaignLabel: "Albalux · Aseo & Hogar",
    storeId: "abizi",
    storeName: "ABIZI",
    parentSku: "145-304-496-CLO",
    sellerSku: "145-304-496-CLO-900C",
    shopSku: "151009210",
    name: "Cloro Gel Concentrado Albalux 900cc",
    responsible: "Cesar Ortiz",
    masterNormalPrice: 12990,
    storeNormalPrice: 12990,
    discountPct: 10,
    expectedSalePriceRule90: calculateRule90SalePrice(12990, 10),
    declaredSalePriceResponsables: 11690,
    storeSalePrice: 11690,
    saleStartDate: "2026-11-01 00:00:00",
    saleEndDate: "2026-11-30 23:59:59",
    bucket: "ok",
    targetFileLabel: "2_REVISION · OK",
    auditNote: "Conciliado con RESPONSABLES_FB_ALBALUX y planilla-cloros-full.xlsx.",
  },
];

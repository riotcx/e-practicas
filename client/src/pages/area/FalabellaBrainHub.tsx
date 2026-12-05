import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Columns,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  FolderKanban,
  Layers,
  Loader2,
  Search,
  Sparkles,
  Table2,
  TrendingUp,
  Upload,
  Users,
  Webhook,
  X,
} from "lucide-react";
import {
  ABIZI_SELLER_CENTER_LIVE,
  BRAND_LABEL_MAP,
  calculateRule90SalePrice,
  classifySkuBrandAndFolder,
  computeRowDiagnostic,
  DRIVE_FOLDERS_DISTRIBUTION,
  FALABELLA_BRANDS,
  FALABELLA_RESPONSABLES_SUMMARY,
  FALABELLA_STORES,
  hydrateCatalogRows,
  INITIAL_PRICE_AUDIT_ROWS,
  INITIAL_PRODUCT_STOCK_ROWS,
  MASTER_SOURCE_SCHEMAS,
  type CompactCatalogFolderSummary,
  type FalabellaBrandCatalog,
  type FalabellaBrandId,
  type FalabellaCatalogPayload,
  type FalabellaMasterSource,
  type FalabellaResponsibleMetric,
  type FalabellaStoreId,
  type FalabellaStoreMeta,
  type PriceAuditBucket,
  type PriceUpdateAuditRow,
  type ProductStockRow,
  type StockDiagnosticStatus,
} from "../../data/falabellaBrainData";
import { parseSpreadsheetFile } from "../../utils/spreadsheetImport";
import { ProgressBar } from "../../components/ui";

interface FalabellaBrainHubProps {
  onGoToTasks: () => void;
}

type FalabellaMainPanel = "product_stock" | "price_updates" | "drive_sources" | "seller_center_live";
type StockSubView = "skus" | "folders";

type ActiveModalState =
  | { type: "source"; source: FalabellaMasterSource; brand: FalabellaBrandCatalog }
  | { type: "responsible"; responsible: FalabellaResponsibleMetric }
  | { type: "sku"; stockRow?: ProductStockRow; priceRow?: PriceUpdateAuditRow }
  | null;

const DIAGNOSTIC_META: Record<
  StockDiagnosticStatus,
  { label: string; dot: string; pill: string }
> = {
  ok_stock50: {
    label: "Con stock",
    dot: "bg-done",
    pill: "border-done/30 bg-done/10 text-done",
  },
  warn_media400: {
    label: "Foto 400",
    dot: "bg-warning",
    pill: "border-warning/30 bg-warning/10 text-warning",
  },
  warn_stock0: {
    label: "Stock 0",
    dot: "bg-warning",
    pill: "border-warning/35 bg-warning/10 text-warning",
  },
  err_empty_shopsku: {
    label: "Sin ShopSku",
    dot: "bg-danger",
    pill: "border-danger/30 bg-danger/10 text-danger",
  },
  missing_photo: {
    label: "Sin foto",
    dot: "bg-faint",
    pill: "border-border bg-panelRaised text-muted",
  },
};

const PRICE_BUCKET_META: Record<
  PriceAuditBucket,
  { code: string; label: string; action: string; pill: string }
> = {
  ok: {
    code: "2_REVISION",
    label: "Precio y oferta OK",
    action: "Conciliado",
    pill: "border-done/30 bg-done/10 text-done",
  },
  archivo_3_sin_oferta: {
    code: "3_CARGA",
    label: "Falta oferta",
    action: "Subir Archivo 3",
    pill: "border-warning/30 bg-warning/10 text-warning",
  },
  archivo_3_mal_redondeo: {
    code: "3_CARGA",
    label: "Redondeo ≠ Regla 90",
    action: "Subir Archivo 3",
    pill: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  archivo_4_fecha_fin: {
    code: "4_CARGA",
    label: "Hora fin 00:00:00",
    action: "Subir Archivo 4",
    pill: "border-info/30 bg-info/10 text-info",
  },
  archivo_5_discrepancia_normal: {
    code: "5_DISCREPANCIA",
    label: "Precio normal ≠ Maestro",
    action: "Aprobar Archivo 5",
    pill: "border-danger/30 bg-danger/10 text-danger",
  },
};

function formatCLP(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return `$${Math.round(value).toLocaleString("es-CL")}`;
}

export function FalabellaBrainHub({}: FalabellaBrainHubProps) {
  const uid = useId();
  const [activePanel, setActivePanel] = useState<FalabellaMainPanel>("product_stock");
  const [stockSubView, setStockSubView] = useState<StockSubView>("skus");
  const [selectedBrand, setSelectedBrand] = useState<FalabellaBrandId>("all");
  const [selectedStoreFilter, setSelectedStoreFilter] = useState<"all" | FalabellaStoreId>("all");

  const [storesMeta, setStoresMeta] = useState<Record<FalabellaStoreId, FalabellaStoreMeta>>(FALABELLA_STORES);
  const [stockRows, setStockRows] = useState<ProductStockRow[]>(INITIAL_PRODUCT_STOCK_ROWS);
  const [priceRows, setPriceRows] = useState<PriceUpdateAuditRow[]>(INITIAL_PRICE_AUDIT_ROWS);

  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogLoadedCount, setCatalogLoadedCount] = useState<number | null>(null);
  const [catalogFolders, setCatalogFolders] = useState<CompactCatalogFolderSummary[]>([]);

  const [stockSearch, setStockSearch] = useState("");
  const deferredStockSearch = useDeferredValue(stockSearch);
  const [stockDiagFilter, setStockDiagFilter] = useState<"all" | StockDiagnosticStatus>("all");
  const [selectedFolderFilter, setSelectedFolderFilter] = useState<string>("all");
  const [selectedRespFilter, setSelectedRespFilter] = useState<string>("all");
  const [stockPage, setStockPage] = useState(1);
  const [stockPageSize, setStockPageSize] = useState<number>(100);
  const [importTargetStore, setImportTargetStore] = useState<FalabellaStoreId>("crazy");
  const [lastImportBanner, setLastImportBanner] = useState<string | null>(null);

  const [priceSearch, setPriceSearch] = useState("");
  const [priceBucketFilter, setPriceBucketFilter] = useState<"all" | PriceAuditBucket>("all");
  const [calcNormalPrice, setCalcNormalPrice] = useState<number>(49990);
  const [calcDiscountPct, setCalcDiscountPct] = useState<number>(15);
  const [calcDeclaredOffer, setCalcDeclaredOffer] = useState<number>(42490);

  const [respSearch, setRespSearch] = useState("");

  // Estado del modal nativo <dialog> y buscador interno del modal
  const [modalState, setModalState] = useState<ActiveModalState>(null);
  const [modalSearch, setModalSearch] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  const stockFileInputRef = useRef<HTMLInputElement>(null);
  const priceFileInputRef = useRef<HTMLInputElement>(null);

  // Cargar el catálogo real completo (17.006 SKUs de Abizi, Crazy y Ofertas + maestros Excel)
  useEffect(() => {
    let cancelled = false;
    setCatalogLoading(true);
    fetch(`${import.meta.env.BASE_URL}data/falabella-catalog.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<FalabellaCatalogPayload>;
      })
      .then((payload) => {
        if (cancelled) return;
        const hydrated = hydrateCatalogRows(payload);
        setStockRows(hydrated);
        setCatalogLoadedCount(hydrated.length);
        setCatalogFolders(payload.foldersSummary || []);
        setStoresMeta((prev) => {
          const next = { ...prev };
          (["abizi", "crazy", "ofertas"] as FalabellaStoreId[]).forEach((st) => {
            const sum = payload.storeSummary?.[st];
            if (!sum) return;
            next[st] = {
              ...prev[st],
              lastStockCut: payload.cutDates?.[st] || prev[st].lastStockCut,
              totalCatalogSkus: sum.totalCatalogSkus,
              stock50Skus: sum.stockPositiveSkus,
              stockZeroSkus: sum.stockZeroSkus,
              emptyShopSkuCount: sum.emptyShopSkuCount,
              media400Alerts: sum.media400Alerts,
              unexAlerts: sum.unexAlerts,
              selfCollisionAlerts: sum.selfCollisionAlerts,
            };
          });
          return next;
        });
      })
      .catch(() => {
        // Mantiene INITIAL_PRODUCT_STOCK_ROWS si el archivo estático no estuviera disponible
      })
      .finally(() => {
        if (!cancelled) setCatalogLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Volver a página 1 al cambiar cualquier filtro de ProductStock
  useEffect(() => {
    setStockPage(1);
  }, [selectedBrand, selectedStoreFilter, selectedFolderFilter, selectedRespFilter, stockDiagFilter, deferredStockSearch, stockPageSize]);

  // Sincronización con elemento nativo <dialog> usando showModal() (guía 'dialog')
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (modalState) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [modalState]);

  const closeModal = () => {
    setModalState(null);
    setModalSearch("");
  };

  const openSourceModal = (source: FalabellaMasterSource, brand?: FalabellaBrandCatalog) => {
    setModalSearch("");
    setModalState({
      type: "source",
      source,
      brand: brand || activeBrandObj,
    });
  };

  const openResponsibleModal = (responsible: FalabellaResponsibleMetric) => {
    setModalSearch("");
    setModalState({ type: "responsible", responsible });
  };

  const openSkuModalFromStock = (row: ProductStockRow) => {
    const matchingPrice = priceRows.find(
      (p) => p.sellerSku === row.sellerSku || p.parentSku === row.parentSku
    );
    setModalSearch("");
    setModalState({ type: "sku", stockRow: row, priceRow: matchingPrice });
  };

  const openSkuModalFromPrice = (row: PriceUpdateAuditRow) => {
    const matchingStock = stockRows.find(
      (s) => s.sellerSku === row.sellerSku || s.parentSku === row.parentSku
    );
    setModalSearch("");
    setModalState({ type: "sku", stockRow: matchingStock, priceRow: row });
  };

  const activeBrandObj = useMemo(
    () =>
      selectedBrand === "all"
        ? FALABELLA_BRANDS[0]
        : FALABELLA_BRANDS.find((b) => b.id === selectedBrand) || FALABELLA_BRANDS[0],
    [selectedBrand]
  );

  const brandSkuCounts = useMemo(() => {
    const counts: Record<FalabellaBrandId, number> = {
      all: stockRows.length,
      iberia_15: 0,
      ripholia_15: 0,
      ripholia_35: 0,
      lady_genny: 0,
      albalux: 0,
      otros: 0,
    };
    for (const row of stockRows) {
      counts[row.brandId] = (counts[row.brandId] || 0) + 1;
    }
    return counts;
  }, [stockRows]);

  const availableFolders = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of stockRows) {
      if (selectedBrand !== "all" && row.brandId !== selectedBrand) continue;
      counts.set(row.driveFolder, (counts.get(row.driveFolder) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([folder, count]) => ({ folder, count }))
      .sort((a, b) => b.count - a.count);
  }, [stockRows, selectedBrand]);

  const availableResponsibles = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of stockRows) {
      if (selectedBrand !== "all" && row.brandId !== selectedBrand) continue;
      counts.set(row.responsible, (counts.get(row.responsible) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [stockRows, selectedBrand]);

  // Contadores dinámicos de las 3 tiendas para la marca/carpeta actualmente seleccionada
  const scopedStoreCards = useMemo(() => {
    const base = {
      abizi: { inCatalog: 0, stockPos: 0, stockZero: 0, emptyShop: 0, media400: 0, missing: 0 },
      crazy: { inCatalog: 0, stockPos: 0, stockZero: 0, emptyShop: 0, media400: 0, missing: 0 },
      ofertas: { inCatalog: 0, stockPos: 0, stockZero: 0, emptyShop: 0, media400: 0, missing: 0 },
    };
    let scopedTotal = 0;
    for (const row of stockRows) {
      if (selectedBrand !== "all" && row.brandId !== selectedBrand) continue;
      if (selectedFolderFilter !== "all" && row.driveFolder !== selectedFolderFilter) continue;
      if (selectedRespFilter !== "all" && row.responsible !== selectedRespFilter) continue;
      scopedTotal++;
      (["abizi", "crazy", "ofertas"] as FalabellaStoreId[]).forEach((st) => {
        const c = row.stores[st];
        if (!c.inCatalog) {
          base[st].missing++;
        } else {
          base[st].inCatalog++;
          if (!c.shopSku) base[st].emptyShop++;
          else if (c.quantity === 0) base[st].stockZero++;
          else if (c.quantity !== null && c.quantity > 0) base[st].stockPos++;
        }
        if (c.feedAlert === "Media 400" || c.feedAlert === "Media 400 + UNEX") {
          base[st].media400++;
        }
      });
    }
    return { scopedTotal, byStore: base };
  }, [stockRows, selectedBrand, selectedFolderFilter, selectedRespFilter]);

  const visibleDriveFolders = useMemo(() => {
    if (catalogFolders.length > 0) {
      return catalogFolders
        .filter((d) => selectedBrand === "all" || d.brandId === selectedBrand)
        .map((d) => ({
          id: `live_fld_${d.folder}`,
          folderPath: d.folder,
          brandId: d.brandId,
          purpose: BRAND_LABEL_MAP[d.brandId],
          fileCount: d.modelsCount,
          modelsCount: d.modelsCount,
          skusCount: d.skusCount,
          abiziInCatalog: d.abiziInCatalog,
          crazyInCatalog: d.crazyInCatalog,
          ofertasInCatalog: d.ofertasInCatalog,
          stockActivePct: d.stockActivePct,
          lastCut: storesMeta.crazy.lastStockCut,
          status:
            d.abiziInCatalog === 0 && d.crazyInCatalog === 0 && d.ofertasInCatalog === 0
              ? ("Pendiente de foto" as const)
              : d.stockActivePct >= 80
              ? ("Conciliado 3 tiendas" as const)
              : ("En catálogo · Revisar alertas" as const),
          highlightNote: `${d.modelsCount.toLocaleString("es-CL")} modelos · ${d.stockActivePct}% con stock activo · ${d.stockZeroCount.toLocaleString("es-CL")} con Stock 0.`,
        }));
    }
    return DRIVE_FOLDERS_DISTRIBUTION.filter(
      (d) => selectedBrand === "all" || d.brandId === selectedBrand
    );
  }, [catalogFolders, selectedBrand, storesMeta.crazy.lastStockCut]);

  // Base sin filtro de diagnóstico para mostrar contadores exactos en cada píldora
  const stockRowsBeforeDiag = useMemo(() => {
    const q = deferredStockSearch.trim().toLowerCase();
    return stockRows.filter((row) => {
      if (selectedBrand !== "all" && row.brandId !== selectedBrand) return false;
      if (selectedFolderFilter !== "all" && row.driveFolder !== selectedFolderFilter) return false;
      if (selectedRespFilter !== "all" && row.responsible !== selectedRespFilter) return false;
      if (selectedStoreFilter !== "all" && !row.stores[selectedStoreFilter].inCatalog) return false;
      if (!q) return true;
      return (
        row.sellerSku.toLowerCase().includes(q) ||
        row.parentSku.toLowerCase().includes(q) ||
        row.name.toLowerCase().includes(q) ||
        row.responsible.toLowerCase().includes(q) ||
        row.driveFolder.toLowerCase().includes(q) ||
        row.stores.abizi.shopSku.toLowerCase().includes(q) ||
        row.stores.crazy.shopSku.toLowerCase().includes(q) ||
        row.stores.ofertas.shopSku.toLowerCase().includes(q)
      );
    });
  }, [stockRows, selectedBrand, selectedFolderFilter, selectedRespFilter, selectedStoreFilter, deferredStockSearch]);

  const diagCounts = useMemo(() => {
    const c: Record<"all" | StockDiagnosticStatus, number> = {
      all: stockRowsBeforeDiag.length,
      ok_stock50: 0,
      warn_stock0: 0,
      err_empty_shopsku: 0,
      warn_media400: 0,
      missing_photo: 0,
    };
    for (const row of stockRowsBeforeDiag) {
      c[row.diagnostic] = (c[row.diagnostic] || 0) + 1;
    }
    return c;
  }, [stockRowsBeforeDiag]);

  const filteredStockRows = useMemo(() => {
    if (stockDiagFilter === "all") return stockRowsBeforeDiag;
    return stockRowsBeforeDiag.filter((row) => row.diagnostic === stockDiagFilter);
  }, [stockRowsBeforeDiag, stockDiagFilter]);

  const totalStockPages = Math.max(1, Math.ceil(filteredStockRows.length / stockPageSize));
  const safeStockPage = Math.min(stockPage, totalStockPages);
  const paginatedStockRows = useMemo(() => {
    const start = (safeStockPage - 1) * stockPageSize;
    return filteredStockRows.slice(start, start + stockPageSize);
  }, [filteredStockRows, safeStockPage, stockPageSize]);

  const filteredPriceRows = useMemo(() => {
    const q = priceSearch.trim().toLowerCase();
    return priceRows.filter((row) => {
      if (selectedBrand !== "all" && row.brandId !== selectedBrand) return false;
      if (selectedStoreFilter !== "all" && row.storeId !== selectedStoreFilter) return false;
      if (priceBucketFilter !== "all" && row.bucket !== priceBucketFilter) return false;
      if (!q) return true;
      return (
        row.sellerSku.toLowerCase().includes(q) ||
        row.parentSku.toLowerCase().includes(q) ||
        row.shopSku.toLowerCase().includes(q) ||
        row.name.toLowerCase().includes(q) ||
        row.responsible.toLowerCase().includes(q)
      );
    });
  }, [priceRows, selectedBrand, selectedStoreFilter, priceBucketFilter, priceSearch]);

  const filteredResponsables = useMemo(() => {
    const q = respSearch.trim().toLowerCase();
    if (!q) return FALABELLA_RESPONSABLES_SUMMARY;
    return FALABELLA_RESPONSABLES_SUMMARY.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.roleLabel.toLowerCase().includes(q) ||
        r.brandsLabel.toLowerCase().includes(q)
    );
  }, [respSearch]);

  const handleProductStockFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseSpreadsheetFile(file);
      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        setLastImportBanner(`El archivo ${file.name} está vacío o no tiene filas legibles.`);
        return;
      }
      const headers = parsed.headers.map((h) => h.trim());
      const skuIdx = headers.findIndex((h) => /sellersku|sku del vendedor|sku hijo|sku ml/i.test(h));
      const shopIdx = headers.findIndex((h) => /shopsku|sku falabella/i.test(h));
      const qtyIdx = headers.findIndex((h) => /quantity|stock|cantidad/i.test(h));
      const nameIdx = headers.findIndex((h) => /name|nombre|descripcion|descripción/i.test(h));
      const priceIdx = headers.findIndex((h) => /pricefalabella|precio final|precio normal|^precio$/i.test(h));
      const respIdx = headers.findIndex((h) => /responsable/i.test(h));

      if (skuIdx === -1) {
        setLastImportBanner(
          `El archivo ${file.name} no contiene una columna SellerSku / SKU Hijo / SKU ML.`
        );
        return;
      }

      const parsedMap = new Map<
        string,
        { shopSku: string; qty: number | null; name: string; price: number; resp: string }
      >();
      let stockPos = 0;
      let stock0 = 0;
      let emptyShop = 0;

      for (const cols of parsed.rows) {
        const sellerSku = (cols[skuIdx] || "").trim();
        if (!sellerSku) continue;
        const shopSku = shopIdx >= 0 ? (cols[shopIdx] || "").trim() : "";
        const rawQty = qtyIdx >= 0 ? (cols[qtyIdx] ?? "").trim() : "";
        const qty = rawQty === "" ? null : Number(rawQty.replace(",", "."));
        const safeQty = qty !== null && Number.isFinite(qty) ? Math.round(qty) : null;
        const name = nameIdx >= 0 ? (cols[nameIdx] || "").trim() : "";
        const rawPrice = priceIdx >= 0 ? (cols[priceIdx] || "").replace(/[^0-9.,]/g, "").replace(",", ".") : "";
        const price = rawPrice ? Math.round(Number(rawPrice)) || 0 : 0;
        const resp = respIdx >= 0 ? (cols[respIdx] || "").trim() : "";

        parsedMap.set(sellerSku, { shopSku, qty: safeQty, name, price, resp });
        if (!shopSku && shopIdx >= 0) emptyShop++;
        else if (safeQty === 0) stock0++;
        else if (safeQty !== null && safeQty > 0) stockPos++;
      }

      const nowStr = new Date().toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" });
      let updatedCount = 0;
      let insertedCount = 0;

      setStockRows((prev) => {
        const seen = new Set<string>();
        const nextRows = prev.map((row) => {
          const hit = parsedMap.get(row.sellerSku);
          if (!hit) return row;
          seen.add(row.sellerSku);
          updatedCount++;
          const nextStores = {
            ...row.stores,
            [importTargetStore]: {
              ...row.stores[importTargetStore],
              inCatalog: true,
              shopSku: hit.shopSku || row.stores[importTargetStore].shopSku,
              quantity: hit.qty !== null ? hit.qty : row.stores[importTargetStore].quantity,
              declaredStatus: "Subida" as const,
            },
          };
          const diagInfo = computeRowDiagnostic(nextStores, true);
          return {
            ...row,
            name: hit.name || row.name,
            normalPrice: hit.price > 0 ? hit.price : row.normalPrice,
            responsible: hit.resp || row.responsible,
            hasMainPhoto: true,
            diagnostic: diagInfo.diagnostic,
            diagnosticNote: diagInfo.diagnosticNote,
            stores: nextStores,
          };
        });

        // Insertar SKUs nuevos que no existían todavía en la tabla
        parsedMap.forEach((hit, sellerSku) => {
          if (seen.has(sellerSku)) return;
          insertedCount++;
          const cls = classifySkuBrandAndFolder(sellerSku, hit.name || sellerSku);
          const emptyCell = {
            inCatalog: false,
            shopSku: "",
            quantity: null,
            declaredStatus: "En Espera" as const,
            feedAlert: "Ninguna" as const,
          };
          const stores: Record<FalabellaStoreId, ProductStockRow["stores"]["abizi"]> = {
            abizi: { ...emptyCell },
            crazy: { ...emptyCell },
            ofertas: { ...emptyCell },
          };
          stores[importTargetStore] = {
            inCatalog: true,
            shopSku: hit.shopSku,
            quantity: hit.qty,
            declaredStatus: "Subida",
            feedAlert: "Ninguna",
          };
          const diagInfo = computeRowDiagnostic(stores, true);
          nextRows.unshift({
            id: `imp_${Date.now()}_${insertedCount}_${sellerSku}`,
            excelRow: 0,
            brandId: cls.brandId,
            brandLabel: BRAND_LABEL_MAP[cls.brandId],
            driveFolder: cls.driveFolder,
            batchFile: file.name,
            parentSku: sellerSku.split(" - ")[0] || sellerSku.split("-").slice(0, -1).join("-") || sellerSku,
            sellerSku,
            name: hit.name || sellerSku,
            size: sellerSku.split("-").slice(-1)[0] || "—",
            ean13: "—",
            responsible: hit.resp || "Importado",
            normalPrice: hit.price,
            salePrice: null,
            packagePieces: 1,
            hasMainPhoto: true,
            diagnostic: diagInfo.diagnostic,
            diagnosticNote: diagInfo.diagnosticNote,
            stores,
          });
        });

        return nextRows;
      });

      setStoresMeta((prev) => ({
        ...prev,
        [importTargetStore]: {
          ...prev[importTargetStore],
          lastStockCut: `Hoy ${nowStr}`,
          totalCatalogSkus: parsedMap.size,
          stock50Skus: stockPos,
          stockZeroSkus: stock0,
          emptyShopSkuCount: emptyShop,
        },
      }));

      setLastImportBanner(
        `${FALABELLA_STORES[importTargetStore].shortName} sincronizado (${file.name} · ${parsed.format.toUpperCase()}): ${parsedMap.size.toLocaleString("es-CL")} SKUs leídos (${updatedCount.toLocaleString("es-CL")} actualizados, ${insertedCount.toLocaleString("es-CL")} nuevos) · ${stockPos.toLocaleString("es-CL")} con stock · ${stock0.toLocaleString("es-CL")} en cero.`
      );
    } catch (err) {
      setLastImportBanner(
        `No se pudo procesar ${file.name}: ${err instanceof Error ? err.message : "formato no reconocido"}.`
      );
    } finally {
      e.target.value = "";
    }
  };

  const handlePriceTemplateUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseSpreadsheetFile(file);
      if (parsed.headers.length === 0 || parsed.rows.length === 0) return;
      const headers = parsed.headers.map((h) => h.trim());
      const skuIdx = headers.findIndex((h) => /sellersku|sku ml|sku/i.test(h));
      const shopIdx = headers.findIndex((h) => /shopsku/i.test(h));
      const priceIdx = headers.findIndex((h) => /pricefalabella|precio final|^price$/i.test(h));
      const saleIdx = headers.findIndex((h) => /saleprice|precio con descuento|oferta/i.test(h));
      const endIdx = headers.findIndex((h) => /saleenddate/i.test(h));
      const nameIdx = headers.findIndex((h) => /name|nombre|descripcion/i.test(h));

      if (skuIdx === -1 || priceIdx === -1) {
        setLastImportBanner(`El archivo ${file.name} requiere SellerSku y PriceFalabella.`);
        return;
      }

      const newRows: PriceUpdateAuditRow[] = [];
      const pricePatchMap = new Map<string, { normal: number; sale: number | null }>();

      for (let i = 0; i < parsed.rows.length; i++) {
        const cols = parsed.rows[i];
        const sellerSku = (cols[skuIdx] || "").trim();
        if (!sellerSku) continue;
        const shopSku = shopIdx >= 0 ? (cols[shopIdx] || "").trim() : "";
        const normal = Math.round(Number((cols[priceIdx] || "").replace(",", "."))) || 0;
        const saleRaw = saleIdx >= 0 ? (cols[saleIdx] || "").trim() : "";
        const sale = saleRaw ? Math.round(Number(saleRaw.replace(",", "."))) || null : null;
        if (normal > 0) pricePatchMap.set(sellerSku, { normal, sale });

        if (newRows.length < 150) {
          const endDate = endIdx >= 0 && cols[endIdx] ? cols[endIdx] : "—";
          const expected90 = calculateRule90SalePrice(normal || 27790, 10);
          const cls = classifySkuBrandAndFolder(sellerSku, nameIdx >= 0 ? cols[nameIdx] : "");

          let bucket: PriceAuditBucket = "ok";
          let targetFileLabel = "2_REVISION · OK";
          let auditNote = "Precio normal y oferta validados.";

          if (sale === null) {
            bucket = "archivo_3_sin_oferta";
            targetFileLabel = `3_CARGA_${FALABELLA_STORES[importTargetStore].name}`;
            auditNote = `Sin oferta. Con Regla del 90 corresponde ${formatCLP(expected90)}.`;
          } else if (sale !== expected90) {
            bucket = "archivo_3_mal_redondeo";
            targetFileLabel = `3_CARGA_${FALABELLA_STORES[importTargetStore].name}`;
            auditNote = `Oferta ${formatCLP(sale)} ≠ Regla 90 (${formatCLP(expected90)}).`;
          } else if (endDate.endsWith("00:00:00")) {
            bucket = "archivo_4_fecha_fin";
            targetFileLabel = `4_CARGA_${FALABELLA_STORES[importTargetStore].name}`;
            auditNote = "Termina 00:00:00 (ajustar a 23:59:59).";
          }

          newRows.push({
            id: `imp_pr_${i}_${Date.now()}`,
            brandId: cls.brandId,
            brandLabel: BRAND_LABEL_MAP[cls.brandId],
            campaignLabel: file.name,
            storeId: importTargetStore,
            storeName: FALABELLA_STORES[importTargetStore].name,
            parentSku: sellerSku.split(" - ")[0] || sellerSku,
            sellerSku,
            shopSku,
            name: (nameIdx >= 0 ? cols[nameIdx] : "") || sellerSku,
            responsible: "Brandon",
            masterNormalPrice: normal,
            storeNormalPrice: normal,
            discountPct: 10,
            expectedSalePriceRule90: expected90,
            declaredSalePriceResponsables: expected90,
            storeSalePrice: sale,
            saleStartDate: "2026-11-01 00:00:00",
            saleEndDate: endDate,
            bucket,
            targetFileLabel,
            auditNote,
          });
        }
      }

      if (pricePatchMap.size > 0) {
        setStockRows((prev) =>
          prev.map((row) => {
            const patch = pricePatchMap.get(row.sellerSku);
            if (!patch) return row;
            return { ...row, normalPrice: patch.normal, salePrice: patch.sale };
          })
        );
      }

      if (newRows.length > 0) {
        setPriceRows((prev) => [...newRows, ...prev]);
        setLastImportBanner(
          `SellerPriceTemplate auditado (${file.name} · ${parsed.format.toUpperCase()}): ${pricePatchMap.size.toLocaleString("es-CL")} precios sincronizados con ProductStock y ${newRows.length} filas auditadas para ${FALABELLA_STORES[importTargetStore].shortName}.`
        );
      }
    } catch (err) {
      setLastImportBanner(
        `Error al leer ${file.name}: ${err instanceof Error ? err.message : "formato no soportado"}.`
      );
    } finally {
      e.target.value = "";
    }
  };

  const handleExportCurrentStockCsv = () => {
    const headers = [
      "Fila",
      "Marca",
      "SKU_Padre",
      "SellerSku",
      "Talla",
      "Responsable",
      "Precio",
      "Abizi_ShopSku",
      "Abizi_Stock",
      "Crazy_ShopSku",
      "Crazy_Stock",
      "Ofertas_ShopSku",
      "Ofertas_Stock",
      "Estado",
    ];
    const lines = filteredStockRows.map((r) =>
      [
        r.excelRow,
        r.brandLabel,
        r.parentSku,
        r.sellerSku,
        r.size,
        r.responsible,
        r.normalPrice,
        r.stores.abizi.shopSku,
        r.stores.abizi.quantity ?? "",
        r.stores.crazy.shopSku,
        r.stores.crazy.quantity ?? "",
        r.stores.ofertas.shopSku,
        r.stores.ofertas.quantity ?? "",
        DIAGNOSTIC_META[r.diagnostic].label,
      ].join(";")
    );
    const blob = new Blob([[headers.join(";"), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ProductStock_Falabella_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPriceTemplateCsv = () => {
    const headers = [
      "Tienda",
      "SellerSku",
      "ShopSku",
      "PriceFalabella",
      "SalePriceFalabella_Regla90",
      "SaleStartDateFalabella",
      "SaleEndDateFalabella",
      "Archivo",
    ];
    const lines = filteredPriceRows.map((r) =>
      [
        r.storeName,
        r.sellerSku,
        r.shopSku,
        r.masterNormalPrice,
        r.expectedSalePriceRule90,
        r.saleStartDate === "—" ? "2026-11-01 00:00:00" : r.saleStartDate,
        "2026-11-30 23:59:59",
        r.targetFileLabel,
      ].join(";")
    );
    const blob = new Blob([[headers.join(";"), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `SellerPriceTemplate_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const calculatedRule90 = calculateRule90SalePrice(calcNormalPrice, calcDiscountPct);
  const matchesDeclared = calculatedRule90 === Number(calcDeclaredOffer);

  return (
    <div className="flex flex-col gap-5">
      <input
        ref={stockFileInputRef}
        type="file"
        accept=".csv,.xlsx,.txt,.tsv"
        onChange={handleProductStockFileUpload}
        className="hidden"
      />
      <input
        ref={priceFileInputRef}
        type="file"
        accept=".csv,.xlsx,.txt,.tsv"
        onChange={handlePriceTemplateUpload}
        className="hidden"
      />

      {/* BARRA SUPERIOR MINIMALISTA: Selector de Marca / Carpeta Drive + Accesos Rápidos Drive/Sheet */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-border bg-panel p-1">
          {[
            { id: "all" as const, label: "Todas las marcas", sub: brandSkuCounts.all.toLocaleString("es-CL") },
            { id: "lady_genny" as const, label: "Lady Genny + Stock", sub: brandSkuCounts.lady_genny.toLocaleString("es-CL") },
            { id: "ripholia_15" as const, label: "Ripholia 15", sub: brandSkuCounts.ripholia_15.toLocaleString("es-CL") },
            { id: "ripholia_35" as const, label: "Ripholia 35", sub: brandSkuCounts.ripholia_35.toLocaleString("es-CL") },
            { id: "iberia_15" as const, label: "Iberia", sub: brandSkuCounts.iberia_15.toLocaleString("es-CL") },
            { id: "albalux" as const, label: "Albalux", sub: brandSkuCounts.albalux.toLocaleString("es-CL") },
            { id: "otros" as const, label: "Otros Bodega", sub: brandSkuCounts.otros.toLocaleString("es-CL") },
          ].map((b) => {
            const active = selectedBrand === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setSelectedBrand(b.id);
                  setSelectedFolderFilter("all");
                }}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-indigo text-white shadow-sm"
                    : "text-muted hover:bg-panelRaised hover:text-ink"
                }`}
              >
                <span>{b.label}</span>
                <span className={`font-hud text-[11px] ${active ? "text-white/85" : "text-faint"}`}>
                  {b.sub}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {catalogLoading ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo/30 bg-indigo/10 px-2.5 py-1 text-xs font-medium text-indigo">
              <Loader2 size={12} className="animate-spin" />
              Cargando 17.006 SKUs...
            </span>
          ) : catalogLoadedCount ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-done/30 bg-done/10 px-2.5 py-1 font-hud text-[11px] font-medium text-done">
              <CheckCircle2 size={12} />
              {catalogLoadedCount.toLocaleString("es-CL")} SKUs reales cargados
            </span>
          ) : null}
          <a
            href="https://drive.google.com/drive/folders/12iHZDMU34tnDlFSVWQQYf10JEeoA0we_"
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary btn-sm"
          >
            <FolderKanban size={13} />
            Drive Falabella
            <ArrowUpRight size={12} className="text-muted" />
          </a>
          <a
            href="https://docs.google.com/spreadsheets/d/1PnMRxizLAPdk5Kils9xgtTfIRHwMTUyCAeh65z_0qa4/edit"
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary btn-sm"
          >
            <FileSpreadsheet size={13} />
            Responsables Iberia
            <ArrowUpRight size={12} className="text-muted" />
          </a>
        </div>
      </div>

      {lastImportBanner && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-done/30 bg-done/10 px-4 py-2.5 text-xs text-ink">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={14} className="shrink-0 text-done" />
            {lastImportBanner}
          </span>
          <button
            type="button"
            onClick={() => setLastImportBanner(null)}
            className="text-xs text-muted hover:text-ink"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* LAS 3 TIENDAS FALABELLA — Tarjetas limpias e interactivas (recalculan en vivo según marca/carpeta filtrada) */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
        {(Object.values(storesMeta) as FalabellaStoreMeta[]).map((st) => {
          const isSelected = selectedStoreFilter === st.id;
          const live = scopedStoreCards.byStore[st.id];
          const denom = Math.max(1, scopedStoreCards.scopedTotal);
          const pPos = Math.round((live.stockPos / denom) * 100);
          const p0 = Math.round((live.stockZero / denom) * 100);
          const pEmpty = Math.round((live.emptyShop / denom) * 100);

          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setSelectedStoreFilter(isSelected ? "all" : st.id)}
              className={`surface group flex flex-col justify-between gap-4 p-4 text-left transition-all ${
                isSelected
                  ? "border-indigo bg-indigo/[0.04] ring-1 ring-indigo/30"
                  : "hover:border-borderLight"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-done" />
                    <span className="text-sm font-semibold tracking-tight text-ink">
                      {st.shortName}
                    </span>
                    {isSelected && (
                      <span className="rounded bg-indigo/15 px-1.5 py-0.5 font-hud text-[10px] font-medium text-indigo">
                        Filtrado
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 font-hud text-[11px] text-faint">
                    {st.totalCatalogSkus.toLocaleString("es-CL")} SKUs totales · Corte {st.lastStockCut}
                  </p>
                </div>

                <div className="text-right">
                  <span className="font-hud text-lg font-semibold text-ink">
                    {live.inCatalog.toLocaleString("es-CL")}
                    <span className="text-xs font-normal text-faint">
                      /{scopedStoreCards.scopedTotal.toLocaleString("es-CL")}
                    </span>
                  </span>
                  <span className="block text-[10px] font-hud text-muted">
                    {selectedBrand === "all" ? "en catálogo global" : "en esta marca"}
                  </span>
                </div>
              </div>

              {/* Barra de proporción minimalista */}
              <div>
                <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-panelRaised">
                  <div style={{ width: `${pPos}%` }} className="bg-done" />
                  <div style={{ width: `${p0}%` }} className="bg-warning" />
                  <div style={{ width: `${pEmpty}%` }} className="bg-danger" />
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-hud text-[11px]">
                  <span className="text-done">{live.stockPos.toLocaleString("es-CL")} con stock</span>
                  <span className={live.stockZero > 0 ? "text-warning" : "text-faint"}>
                    {live.stockZero.toLocaleString("es-CL")} stock 0
                  </span>
                  {live.emptyShop > 0 ? (
                    <span className="text-danger">{live.emptyShop} sin ShopSku</span>
                  ) : (
                    <span className="text-faint">{live.missing} no subido</span>
                  )}
                  {live.media400 > 0 && (
                    <span className="text-warning">{live.media400} foto 400</span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* NAVEGACIÓN PRINCIPAL DE LOS 3 PANELES (cumple guía 'tabs': 1 fila + indicador inferior ::after) */}
      <div className="flex flex-col gap-3 border-b border-border pb-0 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Módulos del cerebro Falabella"
          className="flex items-center gap-1 overflow-x-auto scrollbar-none"
        >
          {[
            {
              id: "product_stock" as const,
              icon: <Database size={14} />,
              label: "ProductStock & Catálogo",
              count: filteredStockRows.length,
            },
            {
              id: "price_updates" as const,
              icon: <Calculator size={14} />,
              label: "Actualización de Precios",
              count: filteredPriceRows.length,
            },
            {
              id: "drive_sources" as const,
              icon: <Layers size={14} />,
              label: "Drive · 5 Fuentes & Responsables",
              count: FALABELLA_RESPONSABLES_SUMMARY.length,
            },
            {
              id: "seller_center_live" as const,
              icon: <TrendingUp size={14} />,
              label: "Seller Center · Ventas, No Vendibles & API",
              count: ABIZI_SELLER_CENTER_LIVE.urgentFindings.length,
            },
          ].map((tab) => {
            const selected = activePanel === tab.id;
            return (
              <button
                key={tab.id}
                id={`${uid}-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={(e) => {
                  setActivePanel(tab.id);
                  e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
                }}
                className={`relative flex flex-none items-center gap-2 px-3.5 py-2.5 text-xs font-medium transition-colors ${
                  selected
                    ? "text-ink after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-indigo"
                    : "text-muted hover:text-ink"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                <span className="rounded-full bg-panelRaised px-1.5 py-0.5 font-hud text-[10px] text-muted">
                  {tab.count.toLocaleString("es-CL")}
                </span>
              </button>
            );
          })}
        </div>

        {/* Acciones contextuales limpias a la derecha de las pestañas */}
        <div className="flex flex-wrap items-center gap-2 pb-2 sm:pb-1.5">
          <select
            aria-label="Tienda destino para importar planilla"
            value={importTargetStore}
            onChange={(e) => setImportTargetStore(e.target.value as FalabellaStoreId)}
            className="h-7 rounded-lg border border-border bg-panel px-2 text-xs text-muted outline-none hover:border-borderLight"
          >
            <option value="abizi">Importar en: Abizi</option>
            <option value="crazy">Importar en: Crazy Family</option>
            <option value="ofertas">Importar en: Ofertas</option>
          </select>

          {activePanel === "product_stock" && (
            <>
              <button
                type="button"
                onClick={() => stockFileInputRef.current?.click()}
                className="btn btn-secondary btn-sm"
              >
                <Upload size={12} />
                Subir CSV / Excel
              </button>
              <button
                type="button"
                onClick={handleExportCurrentStockCsv}
                className="btn btn-ghost btn-sm"
              >
                <Download size={12} />
                Exportar ({filteredStockRows.length.toLocaleString("es-CL")})
              </button>
            </>
          )}

          {activePanel === "price_updates" && (
            <>
              <button
                type="button"
                onClick={() => priceFileInputRef.current?.click()}
                className="btn btn-secondary btn-sm"
              >
                <Upload size={12} />
                Subir Precios CSV / Excel
              </button>
              <button
                type="button"
                onClick={handleExportPriceTemplateCsv}
                className="btn btn-ghost btn-sm"
              >
                <Download size={12} />
                Exportar
              </button>
            </>
          )}
        </div>
      </div>

      {/* =====================================================================
          PANEL 1: PRODUCTSTOCK & DISTRIBUCIÓN POR CARPETAS DE DRIVE
         ===================================================================== */}
      <div
        role="tabpanel"
        aria-labelledby={`${uid}-tab-product_stock`}
        hidden={activePanel !== "product_stock"}
      >
        {activePanel === "product_stock" && (
          <div className="flex flex-col gap-4">
            {/* Barra de filtros minimalista: Estado + Carpeta Drive + Responsable + Buscador + Switch */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: "all" as const, label: "Todos", count: diagCounts.all },
                    { id: "ok_stock50" as const, label: "Con stock", count: diagCounts.ok_stock50 },
                    { id: "warn_stock0" as const, label: "Stock 0", count: diagCounts.warn_stock0 },
                    { id: "err_empty_shopsku" as const, label: "Sin ShopSku", count: diagCounts.err_empty_shopsku },
                    { id: "warn_media400" as const, label: "Foto 400", count: diagCounts.warn_media400 },
                    { id: "missing_photo" as const, label: "Sin Foto", count: diagCounts.missing_photo },
                  ].map((f) => {
                    const active = stockDiagFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setStockDiagFilter(f.id);
                          setStockSubView("skus");
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                          active && stockSubView === "skus"
                            ? "border-indigo/40 bg-indigo/15 font-medium text-ink"
                            : "border-border bg-panel text-muted hover:text-ink"
                        }`}
                      >
                        <span>{f.label}</span>
                        <span className="font-hud text-[10px] text-faint">
                          {f.count.toLocaleString("es-CL")}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {stockSubView === "skus" && (
                    <div className="relative w-full sm:w-64">
                      <Search
                        size={13}
                        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-faint"
                      />
                      <input
                        value={stockSearch}
                        onChange={(e) => setStockSearch(e.target.value)}
                        placeholder="Buscar SKU, nombre, ShopSku..."
                        aria-label="Buscar en todo el catálogo ProductStock"
                        className="input h-8 pl-8 text-xs"
                      />
                    </div>
                  )}

                  <div className="inline-flex shrink-0 rounded-lg border border-border bg-panel p-0.5">
                    <button
                      type="button"
                      onClick={() => setStockSubView("skus")}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        stockSubView === "skus"
                          ? "bg-panelRaised text-ink"
                          : "text-muted hover:text-ink"
                      }`}
                    >
                      Por SKU ({filteredStockRows.length.toLocaleString("es-CL")})
                    </button>
                    <button
                      type="button"
                      onClick={() => setStockSubView("folders")}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        stockSubView === "folders"
                          ? "bg-panelRaised text-ink"
                          : "text-muted hover:text-ink"
                      }`}
                    >
                      Carpetas Drive ({visibleDriveFolders.length})
                    </button>
                  </div>
                </div>
              </div>

              {/* Segunda fila compacta: filtro por Carpeta Drive exacta, Responsable y acceso rápido Solo Brandon */}
              {stockSubView === "skus" && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-panel px-3 py-2 text-xs">
                  <label className="flex items-center gap-1.5 text-muted">
                    <FolderKanban size={13} className="text-indigo" />
                    <span className="text-[11px] font-medium">Carpeta Drive:</span>
                    <select
                      aria-label="Filtrar por carpeta de Drive Falabella"
                      value={selectedFolderFilter}
                      onChange={(e) => setSelectedFolderFilter(e.target.value)}
                      className="h-7 max-w-[260px] rounded-md border border-border bg-base px-2 text-xs text-ink outline-none hover:border-borderLight"
                    >
                      <option value="all">
                        Todas las carpetas ({availableFolders.length})
                      </option>
                      {availableFolders.map((f) => (
                        <option key={f.folder} value={f.folder}>
                          {f.folder} ({f.count.toLocaleString("es-CL")})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex items-center gap-1.5 text-muted">
                    <Users size={13} className="text-info" />
                    <span className="text-[11px] font-medium">Responsable:</span>
                    <select
                      aria-label="Filtrar por responsable"
                      value={selectedRespFilter}
                      onChange={(e) => setSelectedRespFilter(e.target.value)}
                      className="h-7 max-w-[190px] rounded-md border border-border bg-base px-2 text-xs text-ink outline-none hover:border-borderLight"
                    >
                      <option value="all">Todos ({availableResponsibles.length})</option>
                      {availableResponsibles.map((r) => (
                        <option key={r.name} value={r.name}>
                          {r.name} ({r.count.toLocaleString("es-CL")})
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      setSelectedRespFilter((prev) => (prev === "Brandon" ? "all" : "Brandon"))
                    }
                    className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                      selectedRespFilter === "Brandon"
                        ? "border-indigo bg-indigo text-white"
                        : "border-border bg-base text-muted hover:text-ink"
                    }`}
                  >
                    Solo Brandon
                  </button>

                  {(selectedBrand !== "all" ||
                    selectedFolderFilter !== "all" ||
                    selectedRespFilter !== "all" ||
                    selectedStoreFilter !== "all" ||
                    stockDiagFilter !== "all" ||
                    stockSearch.trim() !== "") && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBrand("all");
                        setSelectedFolderFilter("all");
                        setSelectedRespFilter("all");
                        setSelectedStoreFilter("all");
                        setStockDiagFilter("all");
                        setStockSearch("");
                      }}
                      className="ml-auto inline-flex items-center gap-1 text-[11px] font-medium text-indigo hover:underline"
                    >
                      <X size={11} /> Limpiar filtros
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* SUB-VISTA A: TABLA LIMPIA DE PRODUCTSTOCK POR SKU (con paginación rápida para los 17.006 SKUs) */}
            {stockSubView === "skus" ? (
              <div className="surface overflow-hidden">
                <div
                  tabIndex={0}
                  role="region"
                  aria-labelledby={`${uid}-productstock-table-caption`}
                  className="max-h-[580px] overflow-auto"
                >
                  <table className="w-full border-separate border-spacing-0 text-left text-xs">
                    <caption id={`${uid}-productstock-table-caption`} className="sr-only">
                      Tabla completa de validación ProductStock en Abizi, Crazy Family y Ofertas Imperdibles
                    </caption>
                    <thead className="sticky top-0 z-10 bg-panelRaised text-[10px] font-hud uppercase tracking-wider text-faint">
                      <tr>
                        <th scope="col" className="border-b border-border px-4 py-3">SKU Vendedor / Modelo</th>
                        <th scope="col" className="border-b border-border px-3 py-3">Marca / Carpeta Drive</th>
                        <th scope="col" className="border-b border-border px-3 py-3 text-right">Precio</th>
                        <th scope="col" className="border-b border-border px-3 py-3">Abizi</th>
                        <th scope="col" className="border-b border-border px-3 py-3">Crazy Family</th>
                        <th scope="col" className="border-b border-border px-3 py-3">Ofertas</th>
                        <th scope="col" className="border-b border-border px-4 py-3 text-right">Estado & Ficha</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {paginatedStockRows.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-10 text-center text-xs text-muted">
                            No hay SKUs que coincidan con los filtros actuales.
                          </td>
                        </tr>
                      ) : (
                        paginatedStockRows.map((row) => {
                          const meta = DIAGNOSTIC_META[row.diagnostic];
                          return (
                            <tr
                              key={row.id}
                              onClick={() => openSkuModalFromStock(row)}
                              className="cursor-pointer transition-colors hover:bg-panelRaised/45"
                            >
                              <th
                                scope="row"
                                className="sticky left-0 z-[5] border-b border-border/50 bg-panel px-4 py-2.5 text-left font-normal"
                              >
                                <div className="whitespace-nowrap font-hud text-xs font-semibold text-ink">
                                  {row.sellerSku}
                                </div>
                                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
                                  <span className="truncate max-w-[240px]" title={row.name}>
                                    {row.name}
                                  </span>
                                  {row.size && row.size !== "—" && (
                                    <span className="text-faint">· {row.size}</span>
                                  )}
                                </div>
                              </th>

                              <td className="border-b border-border/50 px-3 py-2.5">
                                <span className="block whitespace-nowrap text-xs font-medium text-ink">
                                  {row.driveFolder.replace("Alpargatas / ", "").replace("PRACTICA / ", "")}
                                </span>
                                <span className="font-hud text-[11px] text-faint">
                                  {row.excelRow > 0 ? `Fila ${row.excelRow} · ` : ""}
                                  {row.responsible}
                                </span>
                              </td>

                              <td className="whitespace-nowrap border-b border-border/50 px-3 py-2.5 text-right font-hud text-xs">
                                <span className="block text-ink">
                                  {row.normalPrice > 0 ? formatCLP(row.normalPrice) : "—"}
                                </span>
                                {row.salePrice && row.salePrice > 0 ? (
                                  <span className="block text-[10px] font-medium text-done">
                                    Of. {formatCLP(row.salePrice)}
                                  </span>
                                ) : null}
                              </td>

                              {(["abizi", "crazy", "ofertas"] as FalabellaStoreId[]).map((stId) => {
                                const cell = row.stores[stId];
                                return (
                                  <td
                                    key={stId}
                                    className="whitespace-nowrap border-b border-border/50 px-3 py-2.5 font-hud text-[11px]"
                                  >
                                    {!cell.inCatalog ? (
                                      <span className="text-faint">No subido</span>
                                    ) : (
                                      <div className="flex items-center gap-2">
                                        <span
                                          className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                            cell.quantity !== null && cell.quantity > 0
                                              ? "bg-done/15 text-done"
                                              : cell.quantity === 0
                                              ? "bg-warning/15 text-warning"
                                              : "bg-danger/15 text-danger"
                                          }`}
                                        >
                                          {cell.quantity !== null ? `${cell.quantity} un.` : "Sin ID"}
                                        </span>
                                        <span className="text-muted">
                                          {cell.shopSku ? `#${cell.shopSku}` : "En cola"}
                                        </span>
                                      </div>
                                    )}
                                  </td>
                                );
                              })}

                              <td className="whitespace-nowrap border-b border-border/50 px-4 py-2.5 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <span
                                    title={row.diagnosticNote}
                                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-hud text-[10px] font-medium ${meta.pill}`}
                                  >
                                    <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                                    {meta.label}
                                  </span>
                                  <span className="text-faint hover:text-ink" title="Ver columnas y 5 fuentes">
                                    <Eye size={13} />
                                  </span>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Barra de paginación limpia para navegar instantáneamente los 17.006 SKUs */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-base/50 px-4 py-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-3 text-muted">
                    <span className="font-hud">
                      Mostrando{" "}
                      <strong className="text-ink">
                        {filteredStockRows.length === 0
                          ? 0
                          : ((safeStockPage - 1) * stockPageSize + 1).toLocaleString("es-CL")}
                        –
                        {Math.min(safeStockPage * stockPageSize, filteredStockRows.length).toLocaleString("es-CL")}
                      </strong>{" "}
                      de{" "}
                      <strong className="text-ink">
                        {filteredStockRows.length.toLocaleString("es-CL")}
                      </strong>{" "}
                      SKUs
                    </span>

                    <label className="flex items-center gap-1.5">
                      <span className="text-[11px]">Filas:</span>
                      <select
                        aria-label="Filas por página"
                        value={stockPageSize}
                        onChange={(e) => setStockPageSize(Number(e.target.value))}
                        className="h-7 rounded-md border border-border bg-panel px-1.5 font-hud text-xs text-ink outline-none"
                      >
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                        <option value={250}>250</option>
                      </select>
                    </label>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safeStockPage <= 1}
                      onClick={() => setStockPage(1)}
                      className="btn btn-secondary btn-sm"
                    >
                      Primera
                    </button>
                    <button
                      type="button"
                      disabled={safeStockPage <= 1}
                      onClick={() => setStockPage((p) => Math.max(1, p - 1))}
                      aria-label="Página anterior"
                      className="btn btn-secondary btn-sm"
                    >
                      <ChevronLeft size={13} />
                    </button>
                    <span className="px-2 font-hud text-xs text-ink">
                      {safeStockPage} / {totalStockPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeStockPage >= totalStockPages}
                      onClick={() => setStockPage((p) => Math.min(totalStockPages, p + 1))}
                      aria-label="Página siguiente"
                      className="btn btn-secondary btn-sm"
                    >
                      <ChevronRight size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={safeStockPage >= totalStockPages}
                      onClick={() => setStockPage(totalStockPages)}
                      className="btn btn-secondary btn-sm"
                    >
                      Última
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* SUB-VISTA B: DISTRIBUCIÓN POR CARPETAS DE DRIVE FALABELLA */
              <div className="surface overflow-hidden">
                <div
                  tabIndex={0}
                  role="region"
                  aria-labelledby={`${uid}-drive-folders-caption`}
                  className="overflow-x-auto"
                >
                  <table className="w-full border-separate border-spacing-0 text-left text-xs">
                    <caption id={`${uid}-drive-folders-caption`} className="sr-only">
                      Distribución de ProductStock por carpetas de Drive Falabella
                    </caption>
                    <thead className="sticky top-0 z-10 bg-panelRaised text-[10px] font-hud uppercase tracking-wider text-faint">
                      <tr>
                        <th scope="col" className="border-b border-border px-4 py-3">Carpeta / Lote en Drive</th>
                        <th scope="col" className="border-b border-border px-3 py-3 text-right">Archivos</th>
                        <th scope="col" className="border-b border-border px-3 py-3 text-right">Modelos</th>
                        <th scope="col" className="border-b border-border px-3 py-3 text-right">SKUs</th>
                        <th scope="col" className="border-b border-border px-3 py-3 text-right">Abizi</th>
                        <th scope="col" className="border-b border-border px-3 py-3 text-right">Crazy</th>
                        <th scope="col" className="border-b border-border px-3 py-3 text-right">Ofertas</th>
                        <th scope="col" className="border-b border-border px-4 py-3">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {visibleDriveFolders.map((folder) => (
                        <tr
                          key={folder.id}
                          onClick={() => {
                            setSelectedBrand(folder.brandId);
                            setSelectedFolderFilter(folder.folderPath);
                            setStockSubView("skus");
                          }}
                          className="cursor-pointer hover:bg-panelRaised/45"
                        >
                          <th
                            scope="row"
                            className="sticky left-0 z-[5] border-b border-border/50 bg-panel px-4 py-3 font-normal"
                          >
                            <div className="font-hud text-xs font-semibold text-ink">
                              {folder.folderPath}
                            </div>
                            <div className="mt-0.5 text-[11px] text-muted">{folder.highlightNote}</div>
                          </th>
                          <td className="whitespace-nowrap border-b border-border/50 px-3 py-3 text-right font-hud text-muted">
                            {folder.fileCount}
                          </td>
                          <td className="whitespace-nowrap border-b border-border/50 px-3 py-3 text-right font-hud text-muted">
                            {folder.modelsCount}
                          </td>
                          <td className="whitespace-nowrap border-b border-border/50 px-3 py-3 text-right font-hud font-semibold text-ink">
                            {folder.skusCount.toLocaleString("es-CL")}
                          </td>
                          <td className="whitespace-nowrap border-b border-border/50 px-3 py-3 text-right font-hud text-done">
                            {folder.abiziInCatalog.toLocaleString("es-CL")}
                          </td>
                          <td className="whitespace-nowrap border-b border-border/50 px-3 py-3 text-right font-hud text-done">
                            {folder.crazyInCatalog.toLocaleString("es-CL")}
                          </td>
                          <td className="whitespace-nowrap border-b border-border/50 px-3 py-3 text-right font-hud text-done">
                            {folder.ofertasInCatalog.toLocaleString("es-CL")}
                          </td>
                          <td className="whitespace-nowrap border-b border-border/50 px-4 py-3">
                            <span
                              className={`rounded-full border px-2.5 py-0.5 font-hud text-[10px] ${
                                folder.status === "Conciliado 3 tiendas"
                                  ? "border-done/30 bg-done/10 text-done"
                                  : folder.status === "Pendiente de foto"
                                  ? "border-danger/30 bg-danger/10 text-danger"
                                  : "border-warning/30 bg-warning/10 text-warning"
                              }`}
                            >
                              {folder.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* =====================================================================
          PANEL 2: ACTUALIZACIÓN DE PRECIOS (SELLERPRICETEMPLATE & REGLA DEL 90)
         ===================================================================== */}
      <div
        role="tabpanel"
        aria-labelledby={`${uid}-tab-price_updates`}
        hidden={activePanel !== "price_updates"}
      >
        {activePanel === "price_updates" && (
          <div className="flex flex-col gap-4">
            {/* Conexión directa con las Fuentes Maestras de Precios y Responsables (abre modal de columnas) */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-panel px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-hud text-[11px] uppercase tracking-wider text-faint">
                  Fuentes conectadas a este panel:
                </span>
                {[1, 2, 5].map((idx) => {
                  const src = activeBrandObj.fiveSources.find((s) => s.index === idx);
                  if (!src) return null;
                  return (
                    <button
                      key={src.index}
                      type="button"
                      onClick={() => openSourceModal(src, activeBrandObj)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-base/70 px-2.5 py-1 text-xs text-ink transition-colors hover:border-indigo/50 hover:bg-indigo/10"
                    >
                      <Columns size={12} className="text-indigo" />
                      <span className="font-hud text-[11px] text-indigo">0{src.index}</span>
                      <span className="font-medium">{src.role}:</span>
                      <span className="truncate max-w-[180px] font-hud text-[11px] text-muted">
                        {src.fileName}
                      </span>
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] text-muted">
                Clic en una fuente o producto para inspeccionar columnas
              </span>
            </div>

            {/* Tarjetas de filtro rápido del flujo 0→5 + Calculadora Regla del 90 compacta */}
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:col-span-8">
                {[
                  {
                    id: "ok" as const,
                    code: "2_REVISION",
                    title: "Precios OK",
                    value: "4.334",
                    sub: "Coinciden en tienda",
                    tone: "text-done",
                  },
                  {
                    id: "archivo_3_mal_redondeo" as const,
                    code: "3_CARGA",
                    title: "Oferta / Regla 90",
                    value: "119",
                    sub: "Falta o mal redondeo",
                    tone: "text-warning",
                  },
                  {
                    id: "archivo_4_fecha_fin" as const,
                    code: "4_CARGA",
                    title: "Fecha Fin 00:00",
                    value: "463",
                    sub: "Ajustar a 23:59:59",
                    tone: "text-info",
                  },
                  {
                    id: "archivo_5_discrepancia_normal" as const,
                    code: "5_DISCREPANCIA",
                    title: "Precio Normal",
                    value: "151",
                    sub: "Requiere aprobación",
                    tone: "text-danger",
                  },
                ].map((card) => {
                  const active = priceBucketFilter === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() =>
                        setPriceBucketFilter(active ? "all" : card.id)
                      }
                      className={`surface flex flex-col justify-between p-3.5 text-left transition-all ${
                        active
                          ? "border-indigo bg-indigo/[0.05] ring-1 ring-indigo/30"
                          : "hover:border-borderLight"
                      }`}
                    >
                      <span className="font-hud text-[10px] uppercase tracking-wider text-faint">
                        {card.code}
                      </span>
                      <span className={`mt-1.5 font-hud text-xl font-semibold ${card.tone}`}>
                        {card.value}
                      </span>
                      <span className="mt-0.5 text-xs font-medium text-ink">{card.title}</span>
                      <span className="text-[11px] text-muted">{card.sub}</span>
                    </button>
                  );
                })}
              </div>

              {/* Calculadora Regla del 90 minimalista inline */}
              <div className="surface flex flex-col justify-between p-3.5 lg:col-span-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Calculator size={13} className="text-indigo" />
                    Validador Regla del 90
                  </span>
                  <span
                    className={`font-hud text-xs font-semibold ${
                      matchesDeclared ? "text-done" : "text-amber-300"
                    }`}
                  >
                    Oferta → {formatCLP(calculatedRule90)}
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-hud text-faint">Normal ($)</label>
                    <input
                      type="number"
                      value={calcNormalPrice}
                      onChange={(e) => setCalcNormalPrice(Number(e.target.value) || 0)}
                      className="input mt-0.5 h-7 px-2 font-hud text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-hud text-faint">Dcto (%)</label>
                    <input
                      type="number"
                      value={calcDiscountPct}
                      onChange={(e) => setCalcDiscountPct(Number(e.target.value) || 0)}
                      className="input mt-0.5 h-7 px-2 font-hud text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-hud text-faint">Declarado</label>
                    <input
                      type="number"
                      value={calcDeclaredOffer}
                      onChange={(e) => setCalcDeclaredOffer(Number(e.target.value) || 0)}
                      className="input mt-0.5 h-7 px-2 font-hud text-xs"
                    />
                  </div>
                </div>

                <p className="mt-2 text-[11px] text-muted">
                  {matchesDeclared
                    ? "Coincide con la oferta declarada en Responsables."
                    : `Diferencia de ${formatCLP(Math.abs(calculatedRule90 - calcDeclaredOffer))} frente a Responsables.`}
                </p>
              </div>
            </div>

            {/* Buscador + filtro de tabla de precios */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative w-full sm:w-72">
                <Search
                  size={13}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-faint"
                />
                <input
                  value={priceSearch}
                  onChange={(e) => setPriceSearch(e.target.value)}
                  placeholder="Buscar SellerSku, ShopSku o modelo..."
                  className="input h-8 pl-8 text-xs"
                />
              </div>

              {priceBucketFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setPriceBucketFilter("all")}
                  className="text-xs font-medium text-signal hover:underline"
                >
                  Mostrar todos los estados →
                </button>
              )}
            </div>

            {/* Tabla limpia SellerPriceTemplate (clic en fila abre modal 360°) */}
            <div className="surface overflow-hidden">
              <div
                tabIndex={0}
                role="region"
                aria-labelledby={`${uid}-pricetable-caption`}
                className="max-h-[480px] overflow-auto"
              >
                <table className="w-full border-separate border-spacing-0 text-left text-xs">
                  <caption id={`${uid}-pricetable-caption`} className="sr-only">
                    Tabla de validación SellerPriceTemplate por tienda
                  </caption>
                  <thead className="sticky top-0 z-10 bg-panelRaised text-[10px] font-hud uppercase tracking-wider text-faint">
                    <tr>
                      <th scope="col" className="border-b border-border px-4 py-3">Tienda & ShopSku</th>
                      <th scope="col" className="border-b border-border px-3 py-3">SKU Vendedor / Producto</th>
                      <th scope="col" className="border-b border-border px-3 py-3 text-right">Normal Fuente</th>
                      <th scope="col" className="border-b border-border px-3 py-3 text-right">Normal Tienda</th>
                      <th scope="col" className="border-b border-border px-3 py-3 text-right">Oferta Regla 90</th>
                      <th scope="col" className="border-b border-border px-3 py-3 text-right">Oferta Tienda</th>
                      <th scope="col" className="border-b border-border px-4 py-3 text-right">Archivo & Detalle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {filteredPriceRows.map((row) => {
                      const meta = PRICE_BUCKET_META[row.bucket];
                      const normalDiff = row.masterNormalPrice !== row.storeNormalPrice;
                      return (
                        <tr
                          key={row.id}
                          onClick={() => openSkuModalFromPrice(row)}
                          className="cursor-pointer transition-colors hover:bg-panelRaised/45"
                        >
                          <th
                            scope="row"
                            className="sticky left-0 z-[5] whitespace-nowrap border-b border-border/50 bg-panel px-4 py-3 text-left font-hud"
                          >
                            <div className="text-xs font-semibold text-ink">{row.storeName}</div>
                            <div className="text-[11px] font-normal text-faint">#{row.shopSku}</div>
                          </th>
                          <td className="border-b border-border/50 px-3 py-3">
                            <div className="font-hud text-xs font-medium text-ink">{row.sellerSku}</div>
                            <div className="mt-0.5 text-[11px] text-muted">{row.name}</div>
                          </td>
                          <td className="whitespace-nowrap border-b border-border/50 px-3 py-3 text-right font-hud text-ink">
                            {formatCLP(row.masterNormalPrice)}
                          </td>
                          <td
                            className={`whitespace-nowrap border-b border-border/50 px-3 py-3 text-right font-hud font-semibold ${
                              normalDiff ? "text-danger" : "text-ink"
                            }`}
                          >
                            {formatCLP(row.storeNormalPrice)}
                          </td>
                          <td className="whitespace-nowrap border-b border-border/50 px-3 py-3 text-right font-hud text-done">
                            {formatCLP(row.expectedSalePriceRule90)}
                          </td>
                          <td className="whitespace-nowrap border-b border-border/50 px-3 py-3 text-right font-hud text-ink">
                            {formatCLP(row.storeSalePrice)}
                          </td>
                          <td className="whitespace-nowrap border-b border-border/50 px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <span
                                title={row.auditNote}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-hud text-[10px] font-medium ${meta.pill}`}
                              >
                                {meta.code} · {meta.label}
                              </span>
                              <span className="text-faint hover:text-ink" title="Ver trazabilidad en las 5 fuentes">
                                <Eye size={13} />
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* =====================================================================
          PANEL 3: DRIVE · LAS 5 FUENTES MAESTRAS & MATRIZ DE RESPONSABLES
         ===================================================================== */}
      <div
        role="tabpanel"
        aria-labelledby={`${uid}-tab-drive_sources`}
        hidden={activePanel !== "drive_sources"}
      >
        {activePanel === "drive_sources" && (
          <div className="flex flex-col gap-5">
            {/* Las 5 Fuentes Maestras de la Marca Activa — Tarjetas Interactivas que abren el Modal de Columnas y Datos */}
            <div className="surface p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-ink">
                    5 Fuentes Maestras en Drive · {activeBrandObj.brandName} ({activeBrandObj.campaignName})
                  </h3>
                  <p className="text-xs text-muted">
                    Haz clic en cualquiera de las 5 fuentes para inspeccionar sus columnas, reglas de cruce y filas de ejemplo en un modal.
                  </p>
                </div>
                {activeBrandObj.sheetUrl && (
                  <a
                    href={activeBrandObj.sheetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-xs font-medium text-signal hover:underline"
                  >
                    Abrir hoja maestra <ArrowUpRight size={12} />
                  </a>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                {activeBrandObj.fiveSources.map((src) => (
                  <button
                    key={src.index}
                    type="button"
                    onClick={() => openSourceModal(src, activeBrandObj)}
                    className="group flex flex-col justify-between rounded-xl border border-border bg-base/40 p-3.5 text-left transition-all hover:border-indigo/50 hover:bg-indigo/[0.04]"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-hud">
                        <span className="font-semibold text-indigo">
                          0{src.index} · {src.role}
                        </span>
                        <span className="text-faint">{src.totalRows.toLocaleString("es-CL")} filas</span>
                      </div>
                      <p
                        className="mt-1.5 truncate font-hud text-xs font-semibold text-ink group-hover:text-indigo"
                        title={src.fileName}
                      >
                        {src.fileName}
                      </p>
                      <p className="mt-1 text-[11px] text-muted">Cruce: {src.joinKey}</p>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-2 font-hud text-[10px]">
                      <span className="text-faint">{src.lastUpdated}</span>
                      <span className="flex items-center gap-1 font-medium text-indigo">
                        <Eye size={11} /> Columnas
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Matriz de Responsables Interactiva (clic en fila abre el Modal de Ficha del Responsable) */}
            <div className="surface overflow-hidden">
              <div className="flex flex-col gap-2 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <Users size={14} className="text-indigo" />
                    Responsables del Equipo Falabella (Clic en un integrante para ver sus filas y lotes)
                  </h3>
                </div>
                <div className="relative w-full sm:w-56">
                  <Search
                    size={13}
                    className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-faint"
                  />
                  <input
                    value={respSearch}
                    onChange={(e) => setRespSearch(e.target.value)}
                    placeholder="Buscar integrante..."
                    className="input h-7 pl-8 text-xs"
                  />
                </div>
              </div>

              <div
                tabIndex={0}
                role="region"
                aria-labelledby={`${uid}-responsables-caption`}
                className="overflow-x-auto"
              >
                <table className="w-full border-separate border-spacing-0 text-left text-xs">
                  <caption id={`${uid}-responsables-caption`} className="sr-only">
                    Avance por responsable en las planillas de Falabella
                  </caption>
                  <thead className="sticky top-0 z-10 bg-panelRaised text-[10px] font-hud uppercase tracking-wider text-faint">
                    <tr>
                      <th scope="col" className="border-b border-border px-4 py-2.5">Integrante</th>
                      <th scope="col" className="border-b border-border px-3 py-2.5 text-right">Iberia 15</th>
                      <th scope="col" className="border-b border-border px-3 py-2.5 text-right">Ripholia 35</th>
                      <th scope="col" className="border-b border-border px-3 py-2.5 text-right">Ripholia 15</th>
                      <th scope="col" className="border-b border-border px-3 py-2.5 text-right">Total SKUs</th>
                      <th scope="col" className="border-b border-border px-3 py-2.5 text-right">Abizi</th>
                      <th scope="col" className="border-b border-border px-3 py-2.5 text-right">Crazy</th>
                      <th scope="col" className="border-b border-border px-3 py-2.5 text-right">Ofertas</th>
                      <th scope="col" className="border-b border-border px-4 py-2.5 text-right">Cobertura & Ficha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {filteredResponsables.map((r) => {
                      const pct = Math.round((r.observedOfertas / r.totalAssignedSkus) * 100);
                      return (
                        <tr
                          key={r.name}
                          onClick={() => openResponsibleModal(r)}
                          className="cursor-pointer transition-colors hover:bg-panelRaised/45"
                        >
                          <th
                            scope="row"
                            className="sticky left-0 z-[5] border-b border-border/50 bg-panel px-4 py-2.5 font-medium text-ink"
                          >
                            <div className="flex items-center gap-1.5">
                              <span>{r.name}</span>
                              {r.name.includes("Brandon") && (
                                <span className="rounded bg-indigo/15 px-1.5 py-0.2 font-hud text-[10px] text-indigo">
                                  Tú
                                </span>
                              )}
                            </div>
                          </th>
                          <td className="whitespace-nowrap border-b border-border/50 px-3 py-2.5 text-right font-hud text-muted">
                            {r.iberiaSkus}
                          </td>
                          <td className="whitespace-nowrap border-b border-border/50 px-3 py-2.5 text-right font-hud text-muted">
                            {r.ripholia35Skus}
                          </td>
                          <td className="whitespace-nowrap border-b border-border/50 px-3 py-2.5 text-right font-hud text-muted">
                            {r.ripholia15Skus}
                          </td>
                          <td className="whitespace-nowrap border-b border-border/50 px-3 py-2.5 text-right font-hud font-semibold text-ink">
                            {r.totalAssignedSkus.toLocaleString("es-CL")}
                          </td>
                          <td className="whitespace-nowrap border-b border-border/50 px-3 py-2.5 text-right font-hud text-done">
                            {r.observedAbizi.toLocaleString("es-CL")}
                          </td>
                          <td className="whitespace-nowrap border-b border-border/50 px-3 py-2.5 text-right font-hud text-done">
                            {r.observedCrazy.toLocaleString("es-CL")}
                          </td>
                          <td className="whitespace-nowrap border-b border-border/50 px-3 py-2.5 text-right font-hud text-done">
                            {r.observedOfertas.toLocaleString("es-CL")}
                          </td>
                          <td className="border-b border-border/50 px-4 py-2.5">
                            <div className="flex items-center justify-end gap-2.5">
                              <ProgressBar value={pct} tone="done" className="w-20" />
                              <span className="font-hud text-xs text-ink">{pct}%</span>
                              <Eye size={13} className="text-faint" />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* =====================================================================
          PANEL 4: SELLER CENTER EN VIVO · VENTAS, NO VENDIBLES & AUTOMATIZACIÓN API
         ===================================================================== */}
      <div
        role="tabpanel"
        aria-labelledby={`${uid}-tab-seller_center_live`}
        hidden={activePanel !== "seller_center_live"}
      >
        {activePanel === "seller_center_live" && (() => {
          const sc = ABIZI_SELLER_CENTER_LIVE;
          const cat = sc.catalogBreakdown;
          const pubPct = Math.round((cat.publishedActiveSkus / cat.totalSkus) * 100);
          return (
            <div className="flex flex-col gap-5">
              {/* KPIs Reales extraídos de Seller Center (Abizi) */}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                <div className="surface p-3.5">
                  <span className="font-hud text-[10px] uppercase tracking-wider text-done">
                    Reputación Seller Center
                  </span>
                  <span className="mt-1 block font-hud text-base font-semibold text-ink">
                    {sc.tierBadge}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-muted">
                    {sc.onTimeShippingPct}% envíos a tiempo · 0% reclamos
                  </span>
                </div>

                <div className="surface p-3.5">
                  <span className="font-hud text-[10px] uppercase tracking-wider text-faint">
                    Ventas Brutas (30 días)
                  </span>
                  <span className="mt-1 block font-hud text-base font-semibold text-ink">
                    {formatCLP(sc.grossSales30d)}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-muted">
                    {sc.orders30d} órdenes · {sc.unitsSold30d} unidades · Ticket {formatCLP(sc.avgTicketCLP)}
                  </span>
                </div>

                <div className="surface p-3.5">
                  <span className="font-hud text-[10px] uppercase tracking-wider text-warning">
                    Conversión vs Líder
                  </span>
                  <span className="mt-1 block font-hud text-base font-semibold text-warning">
                    {sc.conversionRatePct}%{" "}
                    <span className="text-xs font-normal text-muted">
                      (Líder: {sc.categoryBenchmarkConversionPct}%)
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[11px] text-muted">
                    {sc.visits30d.toLocaleString("es-CL")} visitas · {sc.categoryRankLabel}
                  </span>
                </div>

                <div className="surface p-3.5">
                  <span className="font-hud text-[10px] uppercase tracking-wider text-done">
                    Realmente Publicados
                  </span>
                  <span className="mt-1 block font-hud text-base font-semibold text-done">
                    {cat.publishedActiveSkus.toLocaleString("es-CL")}{" "}
                    <span className="text-xs font-normal text-muted">({pubPct}%)</span>
                  </span>
                  <span className="mt-0.5 block text-[11px] text-muted">
                    De {cat.totalSkus.toLocaleString("es-CL")} SKUs en Abizi
                  </span>
                </div>

                <div className="surface p-3.5">
                  <span className="font-hud text-[10px] uppercase tracking-wider text-danger">
                    Bloqueados (No Vendibles)
                  </span>
                  <span className="mt-1 block font-hud text-base font-semibold text-danger">
                    {cat.nonSellableTotalSkus.toLocaleString("es-CL")} SKUs
                  </span>
                  <span className="mt-0.5 block text-[11px] text-muted">
                    {cat.nonSellableComplianceSkus.toLocaleString("es-CL")} Compliance ·{" "}
                    {cat.nonSellableMultimediaSkus} Fotos
                  </span>
                </div>
              </div>

              {/* Hallazgos Críticos de Seller Center (Por qué un SKU en ProductStock no vende + Acciones de Venta) */}
              <div className="surface p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <AlertTriangle size={15} className="text-warning" />
                      Diagnóstico en Vivo de Seller Center (Catálogo, Bloqueos de Venta y Oportunidades)
                    </h3>
                    <p className="text-xs text-muted">
                      Hallazgos verificados hoy en <code className="text-ink">sellercenter.falabella.com</code> ({sc.accountEmail} · {sc.observedAt}).
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {sc.urgentFindings.map((f) => {
                    const tone =
                      f.severity === "critical"
                        ? "border-danger/35 bg-danger/[0.04]"
                        : f.severity === "warning"
                        ? "border-warning/35 bg-warning/[0.04]"
                        : "border-done/35 bg-done/[0.04]";
                    const badgeTone =
                      f.severity === "critical"
                        ? "bg-danger/15 text-danger"
                        : f.severity === "warning"
                        ? "bg-warning/15 text-warning"
                        : "bg-done/15 text-done";
                    return (
                      <div key={f.id} className={`rounded-xl border p-3.5 ${tone}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className={`rounded px-2 py-0.5 font-hud text-[10px] font-semibold uppercase ${badgeTone}`}>
                            {f.severity === "critical"
                              ? "Acción Urgente"
                              : f.severity === "warning"
                              ? "Cuello de Botella"
                              : "Palanca de Ventas"}
                          </span>
                        </div>
                        <h4 className="mt-2 text-xs font-semibold text-ink">{f.title}</h4>
                        <p className="mt-1 text-[11px] leading-relaxed text-muted">{f.detail}</p>
                        <p className="mt-2 border-t border-border/60 pt-2 text-[11px] font-medium text-ink">
                          → {f.action}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Top 5 Productos Ganadores + Automatización vía API Oficial Seller Center */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="surface overflow-hidden lg:col-span-6">
                  <div className="border-b border-border px-4 py-3">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <Sparkles size={14} className="text-done" />
                      Top 5 Productos Ganadores en Abizi (Últimos 30 días)
                    </h3>
                    <p className="text-xs text-muted">
                      Concentran las ventas actuales (81,3% en Vestuario Mujer). Prioridad #1 para Black Friday (27 nov).
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-border bg-panelRaised font-hud text-[10px] uppercase text-faint">
                        <tr>
                          <th className="px-3.5 py-2.5">#</th>
                          <th className="px-3 py-2.5">Producto / Marca</th>
                          <th className="px-3 py-2.5 text-right">SKUs</th>
                          <th className="px-3.5 py-2.5">Palanca Comercial</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {sc.topSellingProducts.map((p) => (
                          <tr key={p.rank} className="hover:bg-panelRaised/35">
                            <td className="px-3.5 py-2.5 font-hud font-semibold text-indigo">
                              #{p.rank}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="font-medium text-ink">{p.name}</div>
                              <div className="text-[11px] text-muted">
                                {p.brand} · {p.category}
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5 text-right font-hud text-ink">
                              {p.activeSkusCount}
                            </td>
                            <td className="px-3.5 py-2.5 text-[11px] text-done">{p.growthAction}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="surface overflow-hidden lg:col-span-6">
                  <div className="border-b border-border px-4 py-3">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <Webhook size={14} className="text-indigo" />
                      API Oficial Seller Center (`sellercenter-api.falabella.com`)
                    </h3>
                    <p className="text-xs text-muted">
                      60+ endpoints activos en <code className="text-ink">/api-explorer</code> para automatizar las 3 tiendas sin subir Excel a mano.
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-border bg-panelRaised font-hud text-[10px] uppercase text-faint">
                        <tr>
                          <th className="px-3.5 py-2.5">Endpoint API</th>
                          <th className="px-3 py-2.5">Qué automatiza</th>
                          <th className="px-3.5 py-2.5">Impacto directo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {sc.apiAutomationEndpoints.map((ep) => (
                          <tr key={ep.action} className="hover:bg-panelRaised/35">
                            <td className="whitespace-nowrap px-3.5 py-2.5 font-hud font-semibold text-indigo">
                              {ep.action}
                              <span className="block font-sans text-[10px] font-normal text-faint">
                                {ep.category}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-[11px] text-ink">{ep.purpose}</td>
                            <td className="px-3.5 py-2.5 text-[11px] text-muted">
                              {ep.replacesManualStep}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* =====================================================================
          MODAL NATIVO <dialog> (Inspector de 5 Fuentes, Responsables y Producto 360°)
          Cumple guía 'dialog': <dialog> con showModal(), aria-labelledby, <h1>, light-dismiss pointerdown+pointerup
         ===================================================================== */}
      <dialog
        ref={dialogRef}
        aria-labelledby={`${uid}-dialog-title`}
        onClose={() => setModalState(null)}
        onPointerDown={(e) => {
          const d = dialogRef.current;
          if (!d) return;
          const r = d.getBoundingClientRect();
          pressedOutsideRef.current =
            e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        }}
        onPointerUp={(e) => {
          const d = dialogRef.current;
          if (!d || !pressedOutsideRef.current) return;
          const r = d.getBoundingClientRect();
          const releasedOutside =
            e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
          if (releasedOutside) closeModal();
        }}
        className="m-auto w-full max-w-4xl rounded-2xl border border-border bg-panel p-0 text-ink shadow-2xl"
      >
        {modalState?.type === "source" && (() => {
          const { source, brand } = modalState;
          const schema = MASTER_SOURCE_SCHEMAS[source.role];
          const sampleRows = schema.sampleSheetRows.filter((r) => {
            const q = modalSearch.trim().toLowerCase();
            if (!q) return true;
            return Object.values(r).some((v) => v.toLowerCase().includes(q));
          });
          const sampleHeaders =
            schema.sampleSheetRows.length > 0 ? Object.keys(schema.sampleSheetRows[0]) : [];

          return (
            <div className="flex max-h-[85vh] flex-col">
              {/* Cabecera del Modal */}
              <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-indigo/15 px-2 py-0.5 font-hud text-[10px] font-semibold text-indigo">
                      Fuente Maestra 0{source.index} · {source.role}
                    </span>
                    <span className="font-hud text-xs text-muted">
                      {brand.brandName} ({brand.campaignName})
                    </span>
                  </div>
                  <h1 id={`${uid}-dialog-title`} className="mt-1 font-hud text-base font-semibold text-ink">
                    {source.fileName}
                  </h1>
                  <p className="mt-0.5 text-xs text-muted">
                    Carpeta: <code className="text-ink">{source.driveFolder}</code> · Formato:{" "}
                    {source.sheetOrFormat} · {source.totalRows.toLocaleString("es-CL")} filas
                  </p>
                </div>
                <form method="dialog">
                  <button
                    type="submit"
                    aria-label="Cerrar inspector de fuente"
                    className="btn btn-ghost btn-sm btn-icon"
                  >
                    <X size={16} />
                  </button>
                </form>
              </div>

              {/* Cuerpo desplazable del Modal */}
              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                {/* Selector rápido para cambiar entre las 5 fuentes sin cerrar el modal */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {brand.fiveSources.map((s) => {
                    const active = s.index === source.index;
                    return (
                      <button
                        key={s.index}
                        type="button"
                        onClick={() => openSourceModal(s, brand)}
                        className={`rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                          active
                            ? "border-indigo bg-indigo/15 font-medium text-ink"
                            : "border-border bg-base/50 text-muted hover:text-ink"
                        }`}
                      >
                        0{s.index} · {s.role}
                      </button>
                    );
                  })}
                </div>

                {/* Resumen de propósito y conexión con Stock y Precios */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border bg-base/40 p-3.5">
                    <span className="font-hud text-[10px] uppercase tracking-wider text-faint">
                      Función en el Ecosistema
                    </span>
                    <p className="mt-1 text-xs leading-relaxed text-ink">{schema.purposeSummary}</p>
                  </div>
                  <div className="rounded-xl border border-indigo/30 bg-indigo/[0.04] p-3.5">
                    <span className="font-hud text-[10px] uppercase tracking-wider text-indigo">
                      Conexión con ProductStock y Precios
                    </span>
                    <p className="mt-1 text-xs leading-relaxed text-ink">
                      {schema.connectionToStockAndPrices}
                    </p>
                  </div>
                </div>

                {/* Esquema de Columnas del Excel */}
                <div>
                  <h2 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Columns size={13} className="text-indigo" />
                    Estructura de Columnas y Reglas de Mapeo ({schema.columns.length} bloques)
                  </h2>
                  <div className="overflow-x-auto rounded-xl border border-border">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-border bg-panelRaised font-hud text-[10px] uppercase text-faint">
                        <tr>
                          <th className="px-3 py-2">Col.</th>
                          <th className="px-3 py-2">Encabezado en Excel</th>
                          <th className="px-3 py-2">Tipo</th>
                          <th className="px-3 py-2">Regla / Mapeo Seller Center</th>
                          <th className="px-3 py-2">Ejemplo Real</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {schema.columns.map((col) => (
                          <tr key={col.colLetter} className="hover:bg-panelRaised/30">
                            <td className="whitespace-nowrap px-3 py-2 font-hud font-semibold text-indigo">
                              {col.colLetter}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 font-hud font-medium text-ink">
                              {col.header}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 font-hud text-[11px] text-muted">
                              {col.dataType}
                            </td>
                            <td className="px-3 py-2 text-[11px] text-muted">{col.ruleOrMapping}</td>
                            <td className="whitespace-nowrap px-3 py-2 font-hud text-[11px] text-ink">
                              {col.sampleValue}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Muestra de Filas Reales de esta Fuente */}
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                      <Table2 size={13} className="text-done" />
                      Muestra de Filas Reales en {source.fileName}
                    </h2>
                    <input
                      value={modalSearch}
                      onChange={(e) => setModalSearch(e.target.value)}
                      placeholder="Filtrar filas de ejemplo..."
                      className="input h-7 w-56 text-xs"
                    />
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-border">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-border bg-panelRaised font-hud text-[10px] uppercase text-faint">
                        <tr>
                          {sampleHeaders.map((h) => (
                            <th key={h} className="whitespace-nowrap px-3 py-2">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {sampleRows.map((r, idx) => (
                          <tr key={idx} className="hover:bg-panelRaised/30">
                            {sampleHeaders.map((h) => (
                              <td key={h} className="whitespace-nowrap px-3 py-2 font-hud text-[11px] text-ink">
                                {r[h]}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Pie del Modal */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBrand(brand.id);
                      setActivePanel("product_stock");
                      closeModal();
                    }}
                    className="btn btn-secondary btn-sm"
                  >
                    Ver en ProductStock
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBrand(brand.id);
                      setActivePanel("price_updates");
                      closeModal();
                    }}
                    className="btn btn-secondary btn-sm"
                  >
                    Ver en Actualización de Precios
                  </button>
                  {source.externalUrl && (
                    <a
                      href={source.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary btn-sm"
                    >
                      Abrir Google Sheet <ArrowUpRight size={12} />
                    </a>
                  )}
                </div>
                <form method="dialog">
                  <button type="submit" className="btn btn-primary btn-sm">
                    Cerrar
                  </button>
                </form>
              </div>
            </div>
          );
        })()}

        {modalState?.type === "responsible" && (() => {
          const r = modalState.responsible;
          const pct = Math.round((r.observedOfertas / r.totalAssignedSkus) * 100);
          const isBrandon = r.name.toLowerCase().includes("brandon");

          return (
            <div className="flex max-h-[85vh] flex-col">
              <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
                <div>
                  <span className="rounded bg-indigo/15 px-2 py-0.5 font-hud text-[10px] font-semibold text-indigo">
                    Ficha de Responsable · Área Falabella
                  </span>
                  <h1 id={`${uid}-dialog-title`} className="mt-1 text-base font-semibold text-ink">
                    {r.name} · {r.roleLabel}
                  </h1>
                  <p className="mt-0.5 text-xs text-muted">
                    Marcas asignadas: {r.brandsLabel} · Última actividad: {r.lastActivity}
                  </p>
                </div>
                <form method="dialog">
                  <button type="submit" aria-label="Cerrar ficha" className="btn btn-ghost btn-sm btn-icon">
                    <X size={16} />
                  </button>
                </form>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                {/* KPIs del responsable */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-border bg-base/40 p-3">
                    <span className="font-hud text-[10px] uppercase text-faint">Total SKUs</span>
                    <span className="mt-1 block font-hud text-lg font-semibold text-ink">
                      {r.totalAssignedSkus.toLocaleString("es-CL")}
                    </span>
                    <span className="text-[11px] text-muted">{r.modelsCount} modelos</span>
                  </div>
                  <div className="rounded-xl border border-border bg-base/40 p-3">
                    <span className="font-hud text-[10px] uppercase text-faint">Declarado Creado</span>
                    <span className="mt-1 block font-hud text-lg font-semibold text-indigo">
                      {r.declaredTemplateCreated.toLocaleString("es-CL")}
                    </span>
                    <span className="text-[11px] text-muted">En planilla Responsables</span>
                  </div>
                  <div className="rounded-xl border border-border bg-base/40 p-3">
                    <span className="font-hud text-[10px] uppercase text-faint">En Catálogo (3 tiendas)</span>
                    <span className="mt-1 block font-hud text-lg font-semibold text-done">
                      {r.observedAbizi.toLocaleString("es-CL")}
                    </span>
                    <span className="text-[11px] text-muted">Cobertura {pct}%</span>
                  </div>
                  <div className="rounded-xl border border-border bg-base/40 p-3">
                    <span className="font-hud text-[10px] uppercase text-faint">Pendientes / Sin Foto</span>
                    <span className="mt-1 block font-hud text-lg font-semibold text-warning">
                      {r.pendingPhotoOrBlock}
                    </span>
                    <span className="text-[11px] text-muted">En espera de activo/base</span>
                  </div>
                </div>

                {/* Desglose por marca */}
                <div className="rounded-xl border border-border bg-base/30 p-3.5">
                  <h2 className="text-xs font-semibold text-ink">
                    Distribución por Marca y Campaña en Drive
                  </h2>
                  <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
                    <div className="rounded-lg border border-border bg-panel p-2.5">
                      <span className="text-muted">Alpargatas Iberia 15</span>
                      <span className="mt-0.5 block font-hud text-sm font-semibold text-ink">
                        {r.iberiaSkus} SKUs
                      </span>
                    </div>
                    <div className="rounded-lg border border-border bg-panel p-2.5">
                      <span className="text-muted">Ripholia · Precio 35</span>
                      <span className="mt-0.5 block font-hud text-sm font-semibold text-ink">
                        {r.ripholia35Skus} SKUs
                      </span>
                    </div>
                    <div className="rounded-lg border border-border bg-panel p-2.5">
                      <span className="text-muted">Ripholia · Precio 15</span>
                      <span className="mt-0.5 block font-hud text-sm font-semibold text-ink">
                        {r.ripholia15Skus} SKUs
                      </span>
                    </div>
                  </div>
                  <p className="mt-2.5 text-xs text-muted">{r.note}</p>
                </div>

                {/* Rangos exactos de filas cuando es Brandon */}
                {isBrandon && (
                  <div className="rounded-xl border border-indigo/30 bg-indigo/[0.04] p-3.5 text-xs">
                    <h2 className="font-semibold text-ink">
                      Rangos Exactos de Filas en Hoja 1 (24_11_Responsables_FB_Iberia15_PACK_TRIPACK)
                    </h2>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 font-hud text-[11px]">
                      <div className="rounded-lg border border-done/30 bg-done/10 p-2.5 text-done">
                        <strong>540 SKUs en catálogo (Subida en Abizi, Crazy y Ofertas):</strong>
                        <div className="mt-1 text-ink">
                          Filas 117:144 (28) · 302:409 (108) · 419:549 (131) · 561:687 (127) · 697:809 (113) · 825:857 (33)
                        </div>
                      </div>
                      <div className="rounded-lg border border-warning/30 bg-warning/10 p-2.5 text-warning">
                        <strong>44 SKUs pendientes de foto (En Espera):</strong>
                        <div className="mt-1 text-ink">
                          Filas 410:418 (10-NEG-15-ROJ) · 550:560 (10-NEG-20-MEZ) · 688:696 (10-NEG-25-1) · 810:824 (10-NEG-30-CRU)
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStockSearch(r.name.split(" ")[0]);
                      setStockSubView("skus");
                      setActivePanel("product_stock");
                      closeModal();
                    }}
                    className="btn btn-secondary btn-sm"
                  >
                    Filtrar sus SKUs en ProductStock
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPriceSearch(r.name.split(" ")[0]);
                      setActivePanel("price_updates");
                      closeModal();
                    }}
                    className="btn btn-secondary btn-sm"
                  >
                    Ver sus precios en Actualización de Precios
                  </button>
                </div>
                <form method="dialog">
                  <button type="submit" className="btn btn-primary btn-sm">
                    Cerrar
                  </button>
                </form>
              </div>
            </div>
          );
        })()}

        {modalState?.type === "sku" && (() => {
          const s = modalState.stockRow;
          const p = modalState.priceRow;
          const sellerSku = s?.sellerSku || p?.sellerSku || "";
          const parentSku = s?.parentSku || p?.parentSku || "";
          const name = s?.name || p?.name || "";
          const responsible = s?.responsible || p?.responsible || "Brandon";
          const normalPrice = p?.masterNormalPrice || s?.normalPrice || 0;
          const discountPct = p?.discountPct || (s?.brandId === "ripholia_35" ? 15 : 10);
          const rule90Offer = normalPrice > 0 ? calculateRule90SalePrice(normalPrice, discountPct) : 0;
          const liveSalePrice = p?.storeSalePrice ?? s?.salePrice ?? null;

          return (
            <div className="flex max-h-[85vh] flex-col">
              <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
                <div className="min-w-0">
                  <span className="rounded bg-indigo/15 px-2 py-0.5 font-hud text-[10px] font-semibold text-indigo">
                    Trazabilidad 360° del Producto en las 5 Fuentes
                  </span>
                  <h1 id={`${uid}-dialog-title`} className="mt-1 font-hud text-base font-semibold text-ink">
                    {sellerSku}
                  </h1>
                  <p className="mt-0.5 text-xs text-muted">
                    {name} · SKU Padre: <code className="text-ink">{parentSku}</code> · Responsable:{" "}
                    <strong className="text-ink">{responsible}</strong>
                  </p>
                </div>
                <form method="dialog">
                  <button type="submit" aria-label="Cerrar ficha de SKU" className="btn btn-ghost btn-sm btn-icon">
                    <X size={16} />
                  </button>
                </form>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                {/* Fuentes 1, 2 y 3 para este SKU */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                  <div className="rounded-xl border border-border bg-base/40 p-3.5">
                    <span className="font-hud text-[10px] font-semibold uppercase text-indigo">
                      01 · Hoja Responsables
                    </span>
                    <dl className="mt-2 space-y-1 font-hud text-[11px]">
                      <div className="flex justify-between">
                        <dt className="text-muted">Fila Excel:</dt>
                        <dd className="text-ink">{s?.excelRow ?? "—"}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted">Talla / Formato:</dt>
                        <dd className="text-ink">{s?.size ?? "—"}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted">EAN-13:</dt>
                        <dd className="text-ink">{s?.ean13 ?? "Registrado"}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted">PackagePieces:</dt>
                        <dd className="text-done">{s?.packagePieces ?? 1} bulto físico</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="rounded-xl border border-border bg-base/40 p-3.5">
                    <span className="font-hud text-[10px] font-semibold uppercase text-indigo">
                      02 · Excel Maestro Precios
                    </span>
                    <dl className="mt-2 space-y-1 font-hud text-[11px]">
                      <div className="flex justify-between">
                        <dt className="text-muted">Precio Normal:</dt>
                        <dd className="font-semibold text-ink">
                          {normalPrice > 0 ? formatCLP(normalPrice) : "Sin precio cargado"}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted">Oferta en tienda:</dt>
                        <dd className="text-ink">
                          {liveSalePrice && liveSalePrice > 0 ? formatCLP(liveSalePrice) : "Sin oferta activa"}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted">Regla del 90 ({discountPct}%):</dt>
                        <dd className="font-semibold text-done">
                          {rule90Offer > 0 ? formatCLP(rule90Offer) : "—"}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted">Archivo Destino:</dt>
                        <dd className="text-ink">{p?.targetFileLabel ?? "2_REVISION · OK"}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="rounded-xl border border-border bg-base/40 p-3.5">
                    <span className="font-hud text-[10px] font-semibold uppercase text-indigo">
                      03 · Maestro URL Fotos
                    </span>
                    <dl className="mt-2 space-y-1 font-hud text-[11px]">
                      <div className="flex justify-between">
                        <dt className="text-muted">Imagen Principal (AQ):</dt>
                        <dd className={s?.hasMainPhoto !== false ? "text-done" : "text-danger"}>
                          {s?.hasMainPhoto !== false ? "HTTP 200 OK (JPG)" : "Falta en maestro"}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted">SizeChartUrl (AP):</dt>
                        <dd className="text-done">TABLA-MEDIDAS-UNIVERSAL</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted">Archivo Lote:</dt>
                        <dd className="truncate max-w-[140px] text-ink">{s?.batchFile ?? "Masivo"}</dd>
                      </div>
                    </dl>
                  </div>
                </div>

                {/* Fuentes 4 y 5: Tabla comparativa en las 3 tiendas */}
                {s && (
                  <div>
                    <h2 className="mb-2 text-xs font-semibold text-ink">
                      04 & 05 · Estado en las 3 Tiendas (ProductStock & SellerPriceTemplate)
                    </h2>
                    <div className="overflow-x-auto rounded-xl border border-border">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-border bg-panelRaised font-hud text-[10px] uppercase text-faint">
                          <tr>
                            <th className="px-3.5 py-2">Tienda</th>
                            <th className="px-3 py-2">Presencia</th>
                            <th className="px-3 py-2">ShopSku Propio</th>
                            <th className="px-3 py-2 text-right">QuantityFalabella</th>
                            <th className="px-3 py-2">Estado en Responsables</th>
                            <th className="px-3.5 py-2">Alerta Reporte Feed</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60 font-hud text-[11px]">
                          {(["abizi", "crazy", "ofertas"] as FalabellaStoreId[]).map((stId) => {
                            const cell = s.stores[stId];
                            return (
                              <tr key={stId}>
                                <td className="px-3.5 py-2 font-semibold text-ink">
                                  {FALABELLA_STORES[stId].name}
                                </td>
                                <td className="px-3 py-2">
                                  {cell.inCatalog ? (
                                    <span className="text-done">En catálogo</span>
                                  ) : (
                                    <span className="text-faint">No subido</span>
                                  )}
                                </td>
                                <td className="px-3 py-2 text-ink">
                                  {cell.shopSku ? `#${cell.shopSku}` : "Vacío (en cola)"}
                                </td>
                                <td className="px-3 py-2 text-right font-semibold text-ink">
                                  {cell.quantity !== null ? cell.quantity : "—"}
                                </td>
                                <td className="px-3 py-2 text-muted">{cell.declaredStatus}</td>
                                <td className="px-3.5 py-2 text-warning">{cell.feedAlert}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-border bg-base/40 p-3 text-xs text-muted">
                  <strong className="text-ink">Diagnóstico operativo:</strong>{" "}
                  {s?.diagnosticNote || p?.auditNote}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3">
                <form method="dialog">
                  <button type="submit" className="btn btn-primary btn-sm">
                    Cerrar
                  </button>
                </form>
              </div>
            </div>
          );
        })()}
      </dialog>
    </div>
  );
}

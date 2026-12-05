import { useState, useMemo, useEffect } from "react";
import {
  X,
  Search,
  Check,
  Sparkles,
  Sliders,
  ChevronRight,
  Palette,
  RotateCcw,
} from "lucide-react";
import {
  LUCIDE_CATALOG,
  ICON_CATEGORIES,
  EMOJI_CATEGORIES,
  COLOR_PRESETS,
  type IconDefinition,
} from "./iconCatalog";
import { DynamicIcon, isEmojiString } from "./DynamicIcon";

export interface IconPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (icon: string, color: string) => void;
  currentIcon?: string;
  currentColor?: string;
  title?: string;
  subtitle?: string;
}

export function IconPickerModal({
  isOpen,
  onClose,
  onSelect,
  currentIcon = "Swords",
  currentColor = "#F5A623",
  title = "Personalizar Icono & Color",
  subtitle = "Selecciona un icono vectorial de alta definición o un emoji y define su color de acento.",
}: IconPickerModalProps) {
  const [activeTab, setActiveTab] = useState<"lucide" | "emoji">(
    isEmojiString(currentIcon) ? "emoji" : "lucide"
  );
  const [selectedIcon, setSelectedIcon] = useState<string>(currentIcon || "Swords");
  const [selectedColor, setSelectedColor] = useState<string>(currentColor || "#F5A623");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [customEmoji, setCustomEmoji] = useState("");

  // Sincronizar estado cuando se abre el modal
  useEffect(() => {
    if (isOpen) {
      setSelectedIcon(currentIcon || "Swords");
      setSelectedColor(currentColor || "#F5A623");
      setActiveTab(isEmojiString(currentIcon) ? "emoji" : "lucide");
      setSearchQuery("");
      setSelectedCategory("all");
    }
  }, [isOpen, currentIcon, currentColor]);

  // Cerrar con Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Filtrado reactivo de iconos Lucide
  const filteredLucideIcons = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return LUCIDE_CATALOG.filter((item) => {
      const matchCat = selectedCategory === "all" || item.category === selectedCategory;
      if (!matchCat) return false;
      if (!q) return true;
      const matchName = item.name.toLowerCase().includes(q);
      const matchTag = item.tags.some((t) => t.toLowerCase().includes(q));
      return matchName || matchTag;
    });
  }, [searchQuery, selectedCategory]);

  // Filtrado de Emojis
  const filteredEmojiCategories = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return EMOJI_CATEGORIES;
    return EMOJI_CATEGORIES.map((cat) => ({
      ...cat,
      emojis: cat.emojis.filter((e) => e.includes(q) || cat.category.toLowerCase().includes(q)),
    })).filter((cat) => cat.emojis.length > 0);
  }, [searchQuery]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSelect(selectedIcon, selectedColor);
    onClose();
  };

  const handleCustomEmojiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customEmoji.trim()) {
      setSelectedIcon(customEmoji.trim());
      setCustomEmoji("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/75 backdrop-blur-md animate-in fade-in duration-200 select-none">
      <div
        className="relative w-full max-w-3xl max-h-[92vh] bg-panel border border-border/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-ink"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera HUD */}
        <div className="p-4 sm:p-5 border-b border-border/70 flex items-start justify-between bg-panelRaised/40">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center border transition-all shrink-0"
              style={{
                backgroundColor: `${selectedColor}15`,
                borderColor: `${selectedColor}40`,
                boxShadow: `0 0 16px ${selectedColor}20`,
              }}
            >
              <DynamicIcon icon={selectedIcon} color={selectedColor} size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold tracking-wide text-ink">{title}</h2>
                <span className="text-2xs font-hud uppercase px-2 py-0.5 rounded bg-signal/10 border border-signal/30 text-signal font-medium">
                  100% Custom
                </span>
              </div>
              <p className="text-xs text-muted mt-0.5 max-w-md line-clamp-1">{subtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-faint hover:text-ink hover:bg-panelRaised transition-colors"
            title="Cerrar (Esc)"
          >
            <X size={18} />
          </button>
        </div>

        {/* Sección de Previsualización en Vivo */}
        <div className="px-4 sm:px-5 py-3 border-b border-border/50 bg-panelRaised/20 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
          {/* Vista Cabecera */}
          <div className="p-2.5 rounded-xl border border-border/50 bg-panel flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0"
              style={{
                backgroundColor: `${selectedColor}20`,
                borderColor: `${selectedColor}45`,
                boxShadow: `0 0 12px ${selectedColor}20`,
              }}
            >
              <DynamicIcon icon={selectedIcon} color={selectedColor} size={20} />
            </div>
            <div className="truncate">
              <span className="text-2xs font-hud text-faint block uppercase tracking-wider">
                Cabecera
              </span>
              <span className="text-xs font-semibold text-ink truncate block">Área Activa</span>
            </div>
          </div>

          {/* Vista Barra Lateral */}
          <div className="p-2.5 rounded-xl border border-border/50 bg-panel flex items-center justify-between">
            <div className="flex items-center gap-2 truncate">
              <DynamicIcon icon={selectedIcon} color={selectedColor} size={16} />
              <span className="text-xs text-muted truncate">Item de Menú</span>
            </div>
            <span
              className="text-2xs font-hud px-1.5 py-0.5 rounded font-medium shrink-0"
              style={{
                backgroundColor: `${selectedColor}20`,
                color: selectedColor,
              }}
            >
              Nav
            </span>
          </div>

          {/* Vista Tarjeta Kanban */}
          <div className="p-2.5 rounded-xl border border-border/50 bg-panel flex items-center gap-1.5">
            <span className="text-2xs font-hud text-faint uppercase mr-1">Badge:</span>
            <span
              className="text-2xs flex items-center gap-1 px-1.5 py-0.5 rounded border truncate"
              style={{
                backgroundColor: `${selectedColor}10`,
                borderColor: `${selectedColor}30`,
                color: selectedColor,
              }}
            >
              <DynamicIcon icon={selectedIcon} color={selectedColor} size={11} />
              <span className="truncate max-w-[80px]">Work OS</span>
            </span>
          </div>
        </div>

        {/* Selector de Paleta de Colores HUD */}
        <div className="px-4 sm:px-5 py-3 border-b border-border/50 bg-panelRaised/10">
          <div className="flex items-center justify-between mb-2">
            <label className="text-2xs font-hud text-faint uppercase tracking-wider flex items-center gap-1.5">
              <Palette size={12} className="text-signal" />
              Color de Acento & Temática
            </label>
            <span className="text-2xs font-mono font-medium px-2 py-0.5 rounded bg-panelRaised border border-border text-muted">
              {selectedColor}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {COLOR_PRESETS.map((c) => {
              const isSelected = selectedColor.toLowerCase() === c.hex.toLowerCase();
              return (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setSelectedColor(c.hex)}
                  title={`${c.name} (${c.hex})`}
                  className={`w-7 h-7 rounded-lg transition-transform flex items-center justify-center relative hover:scale-110 ${
                    isSelected ? "ring-2 ring-white ring-offset-2 ring-offset-panel scale-105" : "border border-border/60"
                  }`}
                  style={{ backgroundColor: c.hex }}
                >
                  {isSelected && <Check size={13} className="text-slate-950 stroke-[3]" />}
                </button>
              );
            })}

            {/* Selector de Color Personalizado Libre */}
            <div className="relative flex items-center ml-auto">
              <input
                type="color"
                value={selectedColor}
                onChange={(e) => setSelectedColor(e.target.value)}
                title="Color personalizado libre"
                className="w-7 h-7 rounded-lg cursor-pointer border border-border bg-panelRaised opacity-90 p-0.5"
              />
            </div>
          </div>
        </div>

        {/* Pestañas de Iconos: Lucide vs Emoji */}
        <div className="px-4 sm:px-5 pt-3 pb-2 flex items-center justify-between gap-3 border-b border-border/40">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("lucide")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === "lucide"
                  ? "bg-signal text-slate-950 shadow-sm"
                  : "bg-panelRaised/60 text-muted hover:text-ink hover:bg-panelRaised"
              }`}
            >
              <Sparkles size={13} />
              <span>Iconos Vectoriales (Lucide)</span>
              <span className="text-2xs opacity-75 font-mono">({LUCIDE_CATALOG.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("emoji")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === "emoji"
                  ? "bg-signal text-slate-950 shadow-sm"
                  : "bg-panelRaised/60 text-muted hover:text-ink hover:bg-panelRaised"
              }`}
            >
              <span>🔥</span>
              <span>Emojis</span>
            </button>
          </div>

          {/* Botón de Restaurar */}
          <button
            type="button"
            onClick={() => {
              setSelectedIcon(currentIcon);
              setSelectedColor(currentColor);
            }}
            title="Restablecer original"
            className="flex items-center gap-1 text-2xs text-faint hover:text-muted transition-colors py-1 px-2 rounded hover:bg-panelRaised"
          >
            <RotateCcw size={12} />
            <span className="hidden sm:inline">Restablecer</span>
          </button>
        </div>

        {/* Buscador & Categorías */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-border/40 flex flex-col gap-2">
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-faint pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeTab === "lucide"
                  ? "Buscar por nombre o concepto (ej. fuego, code, meta, rayo, dinero)..."
                  : "Buscar emojis por palabra clave..."
              }
              className="w-full bg-panelRaised border border-border/80 focus:border-signal/70 text-ink placeholder-faint text-xs pl-9 pr-8 py-2 rounded-lg outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-faint hover:text-muted p-0.5"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Chips de Categoría (sólo para pestaña Lucide) */}
          {activeTab === "lucide" && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-2xs">
              {ICON_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-2.5 py-1 rounded-md whitespace-nowrap transition-colors ${
                    selectedCategory === cat.id
                      ? "bg-signal/20 text-signal border border-signal/40 font-medium"
                      : "bg-panelRaised/40 text-muted hover:text-ink hover:bg-panelRaised border border-border/40"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Contenido Principal con Scroll */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 scrollbar-thin">
          {activeTab === "lucide" ? (
            <div>
              {filteredLucideIcons.length === 0 ? (
                <div className="py-12 text-center text-faint text-xs">
                  <Search size={28} className="mx-auto mb-2 opacity-40" />
                  <p>No se encontraron iconos vectoriales para "{searchQuery}".</p>
                  <p className="mt-1 text-2xs">Prueba con otro término o explora los emojis.</p>
                </div>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2.5">
                  {filteredLucideIcons.map((item) => {
                    const isSelected = selectedIcon.toLowerCase() === item.name.toLowerCase();
                    const IconComp = item.icon;
                    return (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => setSelectedIcon(item.name)}
                        className={`flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all group ${
                          isSelected
                            ? "bg-signal/15 border-signal text-signal shadow-signal scale-105"
                            : "bg-panelRaised/40 border-border/60 text-muted hover:text-ink hover:bg-panelRaised hover:border-borderLight"
                        }`}
                        title={`${item.name} (${item.tags.slice(0, 3).join(", ")})`}
                      >
                        <div className="w-8 h-8 flex items-center justify-center mb-1">
                          <IconComp
                            size={20}
                            color={isSelected ? selectedColor : undefined}
                            className={`transition-transform group-hover:scale-110 ${
                              isSelected ? "stroke-[2.5]" : "stroke-[1.75]"
                            }`}
                          />
                        </div>
                        <span className="text-2xs truncate max-w-full font-hud font-normal">
                          {item.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* Pestaña de Emojis */
            <div className="space-y-5">
              {/* Escribir / Pegar Cualquier Emoji */}
              <form
                onSubmit={handleCustomEmojiSubmit}
                className="flex items-center gap-2 p-3 bg-panelRaised/40 border border-border/60 rounded-xl"
              >
                <div className="text-xl">✨</div>
                <div className="flex-1">
                  <label className="text-2xs font-hud text-faint uppercase block mb-0.5">
                    ¿Tienes otro emoji o carácter especial en mente?
                  </label>
                  <input
                    type="text"
                    value={customEmoji}
                    onChange={(e) => setCustomEmoji(e.target.value)}
                    placeholder="Pega o escribe cualquier emoji aquí (ej. 🪐, 🛸, 🥷)..."
                    className="w-full bg-panel border border-border focus:border-signal text-ink text-sm px-2.5 py-1 rounded-md outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!customEmoji.trim()}
                  className="px-3 py-1.5 bg-signal text-slate-950 text-xs font-semibold rounded-lg hover:bg-signal/90 transition-colors disabled:opacity-40"
                >
                  Usar
                </button>
              </form>

              {filteredEmojiCategories.map((group) => (
                <div key={group.category}>
                  <h3 className="text-2xs font-hud text-faint uppercase tracking-wider mb-2">
                    {group.category}
                  </h3>
                  <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-2">
                    {group.emojis.map((emoji) => {
                      const isSelected = selectedIcon === emoji;
                      return (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => setSelectedIcon(emoji)}
                          className={`h-11 rounded-xl flex items-center justify-center text-xl transition-all hover:scale-115 ${
                            isSelected
                              ? "bg-signal/20 border-2 border-signal shadow-signal scale-110"
                              : "bg-panelRaised/40 border border-border/50 hover:bg-panelRaised"
                          }`}
                        >
                          {emoji}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Barra de Acciones Final */}
        <div className="p-4 sm:p-5 border-t border-border/70 flex items-center justify-between bg-panelRaised/50">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted">Seleccionado:</span>
            <span className="font-mono text-xs font-semibold text-ink flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-panel border border-border">
              <DynamicIcon icon={selectedIcon} color={selectedColor} size={15} />
              <span>{selectedIcon}</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-muted hover:text-ink hover:bg-panelRaised rounded-lg border border-border/60 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-slate-950 bg-signal hover:bg-signal/90 rounded-lg shadow-lg shadow-signal/20 active:scale-95 transition-all"
            >
              <Check size={14} className="stroke-[3]" />
              <span>Guardar Icono y Color</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

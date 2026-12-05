import { DynamicIcon } from "./DynamicIcon";
import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Search,
  Bot,
  Sparkles,
  ArrowRight,
  CornerDownLeft,
  X,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  FolderKanban,
  Target,
  Compass,
  Zap,
  Send,
  Loader2,
  Key,
  ShieldCheck,
  RefreshCw,
  HelpCircle
} from "lucide-react";
import { useWorkOS } from "../store";
import { buildSearchIndex, filterSearchItems, type SearchItem } from "../services/searchEngine";
import { gatherAiContextSnapshot } from "../services/aiContext";
import { askCopilot } from "../services/copilotEngine";
import { areaManuals, type ManualSection } from "../data/areaManuals";
import type { View } from "../App";

interface CommandCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: View) => void;
  onNavigateArea?: (areaId: string, submodule?: string) => void;
  onOpenManual?: (manual: ManualSection) => void;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: number;
  source?: "gemini" | "local-context" | "fallback";
}

const QUICK_PROMPTS = [
  { label: "¿Quiénes recuperan el sábado?", query: "¿Quiénes recuperan horas este sábado?" },
  { label: "Prioridades P1 críticas", query: "¿Cuáles son las tareas P1 urgentes y cuellos de botella?" },
  { label: "Resumen general", query: "Dame un resumen general de tareas e integrantes." },
];

export function CommandCenterModal({
  isOpen,
  onClose,
  onNavigate,
  onNavigateArea,
  onOpenManual,
}: CommandCenterModalProps) {
  const store = useWorkOS();
  const { areas, tasks, projects, goals, activeAreaId, setActiveArea } = store;

  const [mode, setMode] = useState<"search" | "ai">("search");
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  // AI Chat State
  const [chatInput, setChatInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [apiKey, setApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem("work_os_gemini_key") || "";
    } catch {
      return "";
    }
  });
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [tempApiKey, setTempApiKey] = useState("");

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: `### 🧠 Asistente Local · Sistema de Práctica
Hola. Puedo consultar al instante los horarios de recuperación de sábados, tareas P1 críticas y estado general por área.

Haz clic en un acceso rápido abajo o escribe tu consulta.`,
      timestamp: Date.now(),
      source: "local-context",
    },
  ]);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const listContainerRef = useRef<HTMLDivElement>(null);

  // Generar índice de búsqueda en memoria
  const searchIndex = useMemo(() => {
    return buildSearchIndex({
      areas: areas || [],
      tasks: tasks || [],
      projects: projects || [],
      goals: goals || [],
      onNavigate: (view: string, _subview?: string, areaId?: string) => {
        onClose();
        if (areaId) {
          if (onNavigateArea) {
            onNavigateArea(areaId);
          } else {
            setActiveArea(areaId);
            onNavigate("area" as View);
          }
        } else {
          onNavigate(view as View);
        }
      },
      onOpenManualModal: (manualId: string) => {
        onClose();
        const found = areaManuals.find((m) => m.id === manualId);
        if (found && onOpenManual) {
          onOpenManual(found);
        }
      },
    });
  }, [areas, tasks, projects, goals]);

  // Resultados filtrados
  const results = useMemo(() => {
    return filterSearchItems(searchIndex, query);
  }, [query, searchIndex]);

  // Resetear selección cuando cambian los resultados
  useEffect(() => {
    setSelectedIndex(0);
  }, [query, results]);

  // Manejo de foco automático al abrir
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        if (mode === "search") {
          searchInputRef.current?.focus();
        } else {
          chatInputRef.current?.focus();
        }
      }, 50);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen, mode]);

  // Scroll automático en el chat
  useEffect(() => {
    if (mode === "ai") {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, mode]);

  // Ejecutar selección de item — cada SearchItem ya contiene su propio callback onSelect
  const handleSelectItem = (item: SearchItem) => {
    item.onSelect();
  };

  // Enviar mensaje al Copilot IA
  const handleSendMessage = async (customMessage?: string) => {
    const textToSend = customMessage || chatInput.trim();
    if (!textToSend || isGenerating) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: textToSend,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!customMessage) setChatInput("");
    setIsGenerating(true);

    try {
      const contextSnapshot = await gatherAiContextSnapshot(store);

      // Excluir el mensaje estático de bienvenida para asegurar que el historial comience con el turno de usuario
      const historyPayload = messages
        .filter((m) => m.id !== "welcome")
        .slice(-8)
        .map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.text }],
        }));

      const copilotResponse = await askCopilot(
        textToSend,
        historyPayload,
        contextSnapshot
      );

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        text: copilotResponse.reply,
        timestamp: Date.now(),
        source: copilotResponse.source,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          text: `**Error en Copilot:** ${err.message || "No se pudo procesar la solicitud."}`,
          timestamp: Date.now(),
          source: "fallback",
        },
      ]);
    } finally {
      setIsGenerating(false);
      setTimeout(() => chatInputRef.current?.focus(), 50);
    }
  };

  // Guardar API Key
  const handleSaveApiKey = () => {
    try {
      localStorage.setItem("work_os_gemini_key", tempApiKey.trim());
      setApiKey(tempApiKey.trim());
      setShowApiKeyModal(false);
    } catch {}
  };

  // Control de teclado en modo Search
  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Tab") {
      e.preventDefault();
      setMode("ai");
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1 < results.length ? prev + 1 : 0));
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 >= 0 ? prev - 1 : results.length - 1));
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (results[selectedIndex]) {
        handleSelectItem(results[selectedIndex]);
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  // Control de teclado en modo AI
  const handleChatKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Tab" && !chatInput) {
      e.preventDefault();
      setMode("search");
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  // Renderizador liviano de Markdown
  const renderFormattedText = (content: string) => {
    const lines = content.split("\n");
    return (
      <div className="space-y-2 text-xs sm:text-sm text-ink/90 leading-relaxed font-sans">
        {lines.map((line, idx) => {
          if (line.startsWith("### ")) {
            return (
              <h3 key={idx} className="font-hud font-bold text-sm sm:text-base text-cyan-300 mt-3 pt-1 mb-1 border-b border-cyan-500/20 pb-1">
                {line.replace("### ", "")}
              </h3>
            );
          }
          if (line.startsWith("## ")) {
            return (
              <h2 key={idx} className="font-hud font-bold text-base sm:text-lg text-ink mt-4 mb-2">
                {line.replace("## ", "")}
              </h2>
            );
          }
          if (line.startsWith("# ")) {
            return (
              <h1 key={idx} className="page-title mt-4 mb-2">
                {line.replace("# ", "")}
              </h1>
            );
          }
          if (line.startsWith("- ") || line.startsWith("* ")) {
            const raw = line.slice(2);
            return (
              <div key={idx} className="flex items-start gap-2 pl-2">
                <span className="text-cyan-400 mt-1 font-bold text-xs">▪</span>
                <span>{renderInlineStyles(raw)}</span>
              </div>
            );
          }
          if (/^\d+\.\s/.test(line)) {
            const num = line.match(/^\d+\./)?.[0];
            const raw = line.replace(/^\d+\.\s*/, "");
            return (
              <div key={idx} className="flex items-start gap-2 pl-2">
                <span className="font-hud text-cyan-400 text-xs mt-0.5">{num}</span>
                <span>{renderInlineStyles(raw)}</span>
              </div>
            );
          }
          if (line.startsWith("> ")) {
            return (
              <div key={idx} className="border-l-2 border-cyan-400/60 pl-3 py-1 bg-cyan-950/20 italic text-cyan-200/90 rounded-r text-xs">
                {renderInlineStyles(line.replace("> ", ""))}
              </div>
            );
          }
          if (line.trim() === "---") {
            return <div key={idx} className="border-t border-border/60 my-2" />;
          }
          if (!line.trim()) {
            return <div key={idx} className="h-1" />;
          }
          return <p key={idx}>{renderInlineStyles(line)}</p>;
        })}
      </div>
    );
  };

  // Soporte básico de estilos inline (**bold**, *italic*, `code`)
  const renderInlineStyles = (text: string) => {
    // Procesar tokens simples
    const parts = text.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={i} className="text-cyan-200 font-semibold">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith("*") && part.endsWith("*")) {
        return <em key={i} className="text-ink/80 italic">{part.slice(1, -1)}</em>;
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code key={i} className="px-1.5 py-0.5 bg-black/50 border border-cyan-500/30 rounded font-mono text-2xs text-cyan-300">
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });
  };

  // Obtener color y etiqueta de categoría (matches SearchCategory from searchEngine.ts)
  const getCategoryBadge = (category: string) => {
    switch (category) {
      case "navigation":
        return { label: "Navegación", color: "#38bdf8", bg: "rgba(56,189,248,0.12)" };
      case "tasks":
        return { label: "Tarea", color: "#fbbf24", bg: "rgba(251,191,36,0.12)" };
      case "company":
        return { label: "Organización", color: "#a855f7", bg: "rgba(168,85,247,0.12)" };
      case "manuals":
        return { label: "Manual", color: "#10b981", bg: "rgba(16,185,129,0.12)" };
      case "actions":
        return { label: "Acción", color: "#f97316", bg: "rgba(249,115,22,0.12)" };
      default:
        return { label: "Sistema", color: "#94a3b8", bg: "rgba(148,163,184,0.12)" };
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-8 sm:pt-16 p-3 sm:p-4 bg-black/60 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-panel border border-border rounded-2xl overflow-hidden text-ink flex flex-col max-h-[85vh] shadow-2xl animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-indigo h-0.5 w-full shrink-0" />

        <div className="px-4 py-3 border-b border-border bg-base/50 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1 bg-base p-1 rounded-xl border border-border">
            <button
              onClick={() => setMode("search")}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                mode === "search"
                  ? "bg-indigo/15 text-ink border border-indigo/35"
                  : "text-muted hover:text-ink hover:bg-panelRaised"
              }`}
            >
              <Search size={14} className={mode === "search" ? "text-indigo" : "text-muted"} />
              <span>Búsqueda</span>
              <kbd className="hidden sm:inline-block px-1 py-0.2 text-2xs font-mono bg-black/40 border border-border rounded text-faint">
                ⌘K
              </kbd>
            </button>

            <button
              onClick={() => setMode("ai")}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-hud transition-all ${
                mode === "ai"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm"
                  : "text-muted hover:text-ink hover:bg-panelRaised"
              }`}
            >
              <Sparkles size={14} className={mode === "ai" ? "text-emerald-400" : "text-muted"} />
              <span>Copilot IA</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {mode === "ai" && (
              <button
                onClick={() => {
                  setTempApiKey(apiKey);
                  setShowApiKeyModal(true);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-2xs font-hud border transition-all ${
                  apiKey
                    ? "bg-emerald-950/30 border-emerald-500/40 text-emerald-300"
                    : "bg-panelRaised border-border text-muted hover:text-ink hover:border-cyan-500/30"
                }`}
                title="Configurar Gemini API Key"
              >
                <Key size={12} />
                <span>{apiKey ? "Gemini 1.5 Activo" : "Modo Local"}</span>
              </button>
            )}

            <span className="hidden sm:inline-block text-2xs font-hud text-faint px-1.5 py-0.5 rounded bg-panelRaised border border-border/50">
              Esc
            </span>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-panelRaised border border-transparent hover:border-border transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* CONTENIDO SEGÚN MODO */}
        {mode === "search" ? (
          /* MODO BÚSQUEDA UNIVERSAL */
          <div className="flex flex-col flex-1 overflow-hidden">
            {/* Input de Búsqueda */}
            <div className="p-3 sm:p-4 border-b border-border/60 flex items-center gap-3 bg-base/60 shrink-0">
              <Search size={18} className="text-cyan-400 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Buscar tareas, manuales, áreas, proyectos, objetivos... (o presiona Tab para Copilot IA)"
                className="w-full bg-transparent text-sm sm:text-base text-ink placeholder:text-muted/60 focus:outline-none font-sans"
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  className="p-1 rounded text-muted hover:text-ink hover:bg-panelRaised text-xs font-hud"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Lista de Resultados */}
            <div
              ref={listContainerRef}
              className="flex-1 overflow-y-auto p-2 space-y-1 divide-y divide-border/20 scrollbar-none"
            >
              {results.length === 0 ? (
                <div className="py-12 px-4 text-center">
                  <p className="text-sm text-muted font-hud">No se encontraron resultados</p>
                  <p className="text-xs text-faint mt-1">
                    Prueba con otra palabra clave o presiona <kbd className="font-mono text-cyan-400">Tab</kbd> para consultar a Copilot IA.
                  </p>
                </div>
              ) : (
                results.map((item, index) => {
                  const isSelected = index === selectedIndex;
                  const badge = getCategoryBadge(item.category);

                  return (
                    <div
                      key={item.id}
                      onClick={() => handleSelectItem(item)}
                      onMouseEnter={() => setSelectedIndex(index)}
                      className={`group flex items-center justify-between gap-3 p-2.5 sm:p-3 rounded-xl cursor-pointer transition-all ${
                        isSelected
                          ? "bg-panelRaised border border-transparent text-ink"
                          : "hover:bg-panelRaised/60 border border-transparent text-ink/80"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-panelRaised"
                        >
                          <DynamicIcon icon={item.icon} color={item.color || badge.color} size={15} />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-xs sm:text-sm truncate text-ink transition-colors">
                              {item.title}
                            </span>
                            <span
                              className="text-2xs font-hud px-2 py-0.2 rounded-full border shrink-0"
                              style={{
                                backgroundColor: badge.bg,
                                borderColor: `${badge.color}40`,
                                color: badge.color,
                              }}
                            >
                              {badge.label}
                            </span>
                            {item.badge === "P1" && (
                              <span className="text-2xs font-hud px-1.5 py-0.2 rounded bg-red-500/20 text-red-400 border border-red-500/40 font-bold">
                                P1 crítico
                              </span>
                            )}
                          </div>
                          {item.subtitle && (
                            <p className="text-xs text-muted truncate mt-0.5 font-sans">
                              {item.subtitle}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isSelected && (
                          <span className="flex items-center gap-1 text-2xs font-hud text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-500/40">
                            Abrir <CornerDownLeft size={11} />
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer de atajos */}
            <div className="p-2.5 sm:px-4 sm:py-2.5 border-t border-border/60 bg-base/80 flex items-center justify-between text-2xs text-muted font-hud shrink-0">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <kbd className="px-1 bg-black/40 border border-border rounded text-faint">↑</kbd>
                  <kbd className="px-1 bg-black/40 border border-border rounded text-faint">↓</kbd> Navegar
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1 bg-black/40 border border-border rounded text-faint">Enter</kbd> Seleccionar
                </span>
                <span className="flex items-center gap-1 hidden sm:flex">
                  <kbd className="px-1 bg-black/40 border border-border rounded text-faint">Tab</kbd> Modo Copilot IA
                </span>
              </div>
              <span className="text-faint">{results.length} resultados indexados</span>
            </div>
          </div>
        ) : (
          /* MODO COPILOT IA */
          <div className="flex flex-col flex-1 overflow-hidden h-[540px]">
            {/* Subheader IA: Indicador de Contexto */}
            <div className="px-4 py-2 bg-emerald-950/20 border-b border-emerald-500/20 flex items-center justify-between text-xs shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="text-emerald-300 font-hud text-2xs">
                  Holding context: brandon & nicolás
                </span>
                <span className="text-muted text-2xs">· 6 Dimensiones Sincronizadas</span>
              </div>
              <span className="text-2xs font-hud text-faint">
                {apiKey ? "Gemini 1.5 Flash" : "Motor Analítico Local"}
              </span>
            </div>

            {/* Historial de Mensajes */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-none">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {msg.role === "assistant" && (
                    <div className="w-7 h-7 rounded-lg bg-emerald-950/80 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5 shadow-sm">
                      <Bot size={15} />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-2xl p-3.5 sm:p-4 text-xs sm:text-sm ${
                      msg.role === "user"
                        ? "bg-cyan-600/20 border border-cyan-500/40 text-ink rounded-tr-none ml-auto"
                        : "bg-panelRaised/70 border border-border/80 rounded-tl-none"
                    }`}
                  >
                    {renderFormattedText(msg.text)}
                    {msg.source && (
                      <div className="mt-2.5 pt-2 border-t border-border/40 flex items-center justify-between text-2xs text-faint font-hud">
                        <span>
                          Fuente:{" "}
                          {msg.source === "gemini" ? (
                            <span className="text-emerald-400 font-semibold">Gemini 1.5 Flash</span>
                          ) : msg.source === "fallback" ? (
                            <span className="text-amber-400 font-semibold">Motor Local (Fallback ⚠️)</span>
                          ) : (
                            <span className="text-cyan-400">Contexto Local</span>
                          )}
                        </span>
                        <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {isGenerating && (
                <div className="flex gap-3 items-center text-muted text-xs animate-pulse pl-1">
                  <div className="w-7 h-7 rounded-lg bg-emerald-950/80 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                    <Loader2 size={15} className="animate-spin" />
                  </div>
                  <span className="font-hud text-emerald-300">
                    Sintetizando respuesta con los datos del holding...
                  </span>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Sugerencias Rápidas */}
            <div className="px-3 py-2 border-t border-border/50 bg-base/40 flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
              <span className="text-2xs font-hud text-faint shrink-0 mr-1 flex items-center gap-1">
                <Zap size={11} className="text-amber-400" /> PROMPTS:
              </span>
              {QUICK_PROMPTS.map((qp, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(qp.query)}
                  disabled={isGenerating}
                  className="px-2.5 py-1 rounded-full text-2xs bg-panelRaised/80 hover:bg-cyan-950/40 border border-border/60 hover:border-cyan-500/40 text-muted hover:text-cyan-200 transition-all whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  {qp.label}
                </button>
              ))}
            </div>

            {/* Input de Chat */}
            <div className="p-3 sm:p-4 border-t border-border/60 bg-base flex items-center gap-2 shrink-0">
              <input
                ref={chatInputRef}
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={handleChatKeyDown}
                placeholder="Pregunta sobre cuellos de botella, Titan, finanzas, ideas o tácticas..."
                disabled={isGenerating}
                className="input flex-1 sm:text-sm"
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={!chatInput.trim() || isGenerating}
                className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 text-xs font-hud font-bold"
              >
                {isGenerating ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                <span className="hidden sm:inline">Enviar</span>
              </button>
            </div>
          </div>
        )}

        {/* Modal interno para configurar GEMINI_API_KEY */}
        {showApiKeyModal && (
          <div className="absolute inset-0 z-20 bg-black/60 flex items-center justify-center p-4 animate-in fade-in duration-150">
            <div className="w-full max-w-md bg-base border border-emerald-500/40 rounded-xl p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-300 font-hud text-sm font-bold">
                  <Key size={16} /> CONFIGURAR GEMINI API KEY
                </div>
                <button
                  onClick={() => setShowApiKeyModal(false)}
                  className="text-muted hover:text-ink p-1 rounded"
                >
                  <X size={16} />
                </button>
              </div>

              <p className="text-xs text-muted leading-relaxed font-sans">
                Para habilitar razonamiento generativo con <strong>Gemini 1.5 Flash</strong>, ingresa tu API Key de Google AI Studio. Si no ingresas ninguna, Work OS usará automáticamente el motor analítico contextual integrado.
              </p>

              <div>
                <label className="text-2xs font-hud text-faint block mb-1">API key (Gemini):</label>
                <input
                  type="password"
                  value={tempApiKey}
                  onChange={(e) => setTempApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="input font-hud"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                {apiKey && (
                  <button
                    onClick={() => {
                      localStorage.removeItem("work_os_gemini_key");
                      setApiKey("");
                      setTempApiKey("");
                      setShowApiKeyModal(false);
                    }}
                    className="text-xs text-red-400 hover:underline font-hud"
                  >
                    Eliminar llave
                  </button>
                )}
                <div className="flex items-center gap-2 ml-auto">
                  <button
                    onClick={() => setShowApiKeyModal(false)}
                    className="btn btn-secondary btn-sm"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleSaveApiKey}
                    className="px-4 py-1.5 rounded-lg text-xs font-hud font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30"
                  >
                    Guardar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

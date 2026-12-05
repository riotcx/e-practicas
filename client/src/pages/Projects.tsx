import { DynamicIcon } from "../components/DynamicIcon";
import { useState, type FormEvent } from "react";
import { Plus, Trash2, Edit3, X, FolderKanban } from "lucide-react";
import { useWorkOS } from "../store";
import { EmptyState, PageHeader, Segmented } from "../components/ui";
import type { Project, ProjectStatus } from "../types";
import { PROJECT_STATUS_LABELS } from "../types";

const STATUSES: ProjectStatus[] = ["activo", "pausado", "archivado"];

export function Projects() {
  const { projects, areas, addProject, updateProject, deleteProject } = useWorkOS();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [filter, setFilter] = useState<ProjectStatus | "todas">("todas");
  const [name, setName] = useState("");
  const [areaId, setAreaId] = useState("");
  const [editName, setEditName] = useState("");
  const [editAreaId, setEditAreaId] = useState("");
  const [editStatus, setEditStatus] = useState<ProjectStatus>("activo");

  const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));
  const filtered = filter === "todas"
    ? projects
    : projects.filter((p) => p.status === filter);

  const grouped: Record<string, Project[]> = {};
  for (const p of filtered) {
    const key = p.status;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(p);
  }

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await addProject({ name: name.trim(), area_id: areaId || null });
    setName("");
    setAreaId("");
    setCreating(false);
  };

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await updateProject(editing.id, { name: editName, area_id: editAreaId || null, status: editStatus });
    setEditing(null);
  };

  const startEdit = (p: Project) => {
    setEditing(p);
    setEditName(p.name);
    setEditAreaId(p.area_id ?? "");
    setEditStatus((p.status as ProjectStatus) || "activo");
  };

  return (
    <div className="page">
      <PageHeader
        title="Proyectos"
        meta={<span className="font-hud text-sm text-muted">{projects.length}</span>}
        actions={
          <button onClick={() => setCreating(true)} className="btn btn-primary">
            <Plus size={14} />
            Nuevo proyecto
          </button>
        }
      />

      {/* Filters */}
      <Segmented
        label="Filtrar por estado"
        className="self-start"
        value={filter as string}
        onChange={(v) => setFilter(v as typeof filter)}
        options={(["todas", ...STATUSES] as string[]).map((s) => ({
          id: s,
          label: s === "todas" ? "Todos" : PROJECT_STATUS_LABELS[s],
        }))}
      />

      {/* Create form */}
      {creating && (
        <form onSubmit={handleCreate} className="mb-6 bg-panel border border-border rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="font-hud text-xs text-faint">Nuevo proyecto</span>
            <button type="button" onClick={() => setCreating(false)} className="text-faint hover:text-ink">
              <X size={14} />
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nombre del proyecto"
              autoFocus
              className="input flex-1"
            />
            <select
              value={areaId}
              onChange={(e) => setAreaId(e.target.value)}
              className="input w-auto"
            >
              <option value="">Sin área</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
            <button type="submit" className="btn btn-primary shrink-0">
              Crear
            </button>
          </div>
        </form>
      )}

      {/* Edit modal */}
      {editing && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto" onClick={() => setEditing(null)}>
          <form
            onSubmit={handleUpdate}
            onClick={(e) => e.stopPropagation()}
            className="bg-panel border border-border rounded-lg w-full max-w-sm max-h-[90vh] overflow-y-auto shadow-2xl p-4 my-auto"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="font-hud text-xs text-faint">Editar proyecto</span>
              <button type="button" onClick={() => setEditing(null)} className="text-faint hover:text-ink">
                <X size={14} />
              </button>
            </div>
            <div className="flex flex-col gap-3">
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="input w-auto"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={editAreaId}
                  onChange={(e) => setEditAreaId(e.target.value)}
                  className="input w-auto"
                >
                  <option value="">Sin área</option>
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as ProjectStatus)}
                  className="input w-auto"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{PROJECT_STATUS_LABELS[s]}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-between mt-2">
                <button
                  type="button"
                  onClick={() => { deleteProject(editing.id); setEditing(null); }}
                  className="btn btn-ghost hover:text-danger"
                >
                  <Trash2 size={12} />
                  Eliminar
                </button>
                <button type="submit" className="btn btn-primary">
                  Guardar
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Project list */}
      {projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban size={20} />}
          title="Aún no hay proyectos"
          description="Agrupa tareas relacionadas en un proyecto para seguir su avance."
          action={
            <button onClick={() => setCreating(true)} className="btn btn-secondary btn-sm">
              <Plus size={13} />
              Nuevo proyecto
            </button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState compact title="No hay proyectos con este filtro" />
      ) : (
        <div className="flex flex-col gap-6">
          {STATUSES.map((status) => {
            const items = grouped[status];
            if (!items || items.length === 0) return null;
            return (
              <div key={status}>
                <h2 className="section-title mb-2 flex items-center gap-1.5">
                  {PROJECT_STATUS_LABELS[status]}
                  <span className="font-hud font-normal text-muted">{items.length}</span>
                </h2>
                <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => startEdit(p)}
                      className="surface group flex cursor-pointer items-center justify-between gap-3 px-4 py-3 transition-colors hover:border-borderLight"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{p.name}</p>
                        {p.description && <p className="mt-0.5 truncate text-xs text-muted">{p.description}</p>}
                        {p.area_id && areaById[p.area_id] && (
                          <p className="mt-1.5 flex items-center gap-1.5 truncate text-xs text-muted">
                            <DynamicIcon icon={areaById[p.area_id].icon} color={areaById[p.area_id].color} size={13} className="shrink-0" />
                            <span>{areaById[p.area_id].name}</span>
                          </p>
                        )}
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); startEdit(p); }}
                        aria-label={`Editar ${p.name}`}
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded text-faint hover:text-ink hover:bg-panel transition-all ml-2"
                      >
                        <Edit3 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

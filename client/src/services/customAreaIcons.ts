export interface CustomAreaConfig {
  icon?: string;
  color?: string;
}

const STORAGE_KEY = "workos-custom-area-icons";
const EVENT_KEY = "workos-area-icons-changed";

export function getCustomAreaConfigs(): Record<string, CustomAreaConfig> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error("Error loading custom area configs from localStorage:", err);
  }
  return {};
}

export function setCustomAreaConfig(
  id: string,
  config: CustomAreaConfig,
  name?: string,
  areaType?: string
): void {
  try {
    const current = getCustomAreaConfigs();

    // Guardar por ID
    if (id) {
      current[id] = { ...current[id], ...config };
    }
    // Guardar también por area_type para máxima resiliencia
    if (areaType) {
      current[areaType] = { ...current[areaType], ...config };
    }
    // Guardar por nombre en minúsculas
    if (name) {
      current[name.toLowerCase()] = { ...current[name.toLowerCase()], ...config };
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    window.dispatchEvent(new CustomEvent(EVENT_KEY, { detail: current }));
  } catch (err) {
    console.error("Error saving custom area config to localStorage:", err);
  }
}

export function getCustomAreaConfigForArea(
  id: string,
  name?: string,
  areaType?: string
): CustomAreaConfig | undefined {
  const all = getCustomAreaConfigs();
  return (
    all[id] ||
    (areaType ? all[areaType] : undefined) ||
    (name ? all[name.toLowerCase()] : undefined)
  );
}

export function mergeAreasWithCustomConfig<
  T extends { id: string; name?: string; area_type?: string; icon?: string; color?: string }
>(areas: T[]): T[] {
  const custom = getCustomAreaConfigs();
  return areas.map((area) => {
    const override =
      custom[area.id] ||
      (area.area_type ? custom[area.area_type] : undefined) ||
      (area.name ? custom[area.name.toLowerCase()] : undefined);

    if (override) {
      return {
        ...area,
        icon: override.icon !== undefined ? override.icon : area.icon,
        color: override.color !== undefined ? override.color : area.color,
      };
    }
    return area;
  });
}

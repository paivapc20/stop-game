import type { LucideIcon } from "lucide-react";
import {
  Apple,
  Armchair,
  Box,
  Briefcase,
  Bug,
  Building2,
  Cake,
  Car,
  Carrot,
  Clapperboard,
  CupSoda,
  Dices,
  Factory,
  Feather,
  Fish,
  FlaskConical,
  Flower2,
  Footprints,
  Gamepad2,
  Globe,
  Goal,
  Guitar,
  Hand,
  Heart,
  Languages,
  MapPin,
  Mic,
  Mic2,
  Orbit,
  Palette,
  PawPrint,
  Puzzle,
  Refrigerator,
  Repeat,
  Shirt,
  Sparkles,
  Sprout,
  Star,
  Tag,
  TreeDeciduous,
  Trophy,
  User,
  Users,
  Utensils,
  Waves,
  Wrench,
} from "lucide-react";
import { normalizeAnswer } from "./letters";
import { WORDS_A } from "./words-a";
import { WORDS_B } from "./words-b";

export type Group = "Clásicas" | "Naturaleza" | "Cultura" | "Otras";

export interface Category {
  id: string;
  label: string;
  short: string;
  icon: LucideIcon;
  group: Group;
  words: Set<string>;
}

const WORDS: Record<string, string> = { ...WORDS_A, ...WORDS_B };

type Def = [id: string, label: string, short: string, icon: LucideIcon, group: Group];

const DEFS: Def[] = [
  ["nombre", "Nombre", "Nombre", User, "Clásicas"],
  ["apellido", "Apellido", "Apellido", Users, "Clásicas"],
  ["fruta", "Fruta", "Fruta", Apple, "Clásicas"],
  ["verdura", "Verdura", "Verdura", Carrot, "Clásicas"],
  ["animal", "Animal", "Animal", PawPrint, "Clásicas"],
  ["pais", "País", "País", Globe, "Clásicas"],
  ["ciudad", "Ciudad", "Ciudad", Building2, "Clásicas"],
  ["cosa", "Cosa u objeto", "Cosa", Box, "Clásicas"],
  ["profesion", "Profesión", "Profesión", Briefcase, "Clásicas"],
  ["color", "Color", "Color", Palette, "Clásicas"],
  ["comida", "Comida", "Comida", Utensils, "Clásicas"],
  ["bebida", "Bebida", "Bebida", CupSoda, "Naturaleza"],
  ["planta", "Planta", "Planta", Sprout, "Naturaleza"],
  ["flor", "Flor", "Flor", Flower2, "Naturaleza"],
  ["arbol", "Árbol", "Árbol", TreeDeciduous, "Naturaleza"],
  ["insecto", "Insecto", "Insecto", Bug, "Naturaleza"],
  ["pez", "Pez", "Pez", Fish, "Naturaleza"],
  ["rio", "Río", "Río", Waves, "Naturaleza"],
  ["astro", "Planeta o astro", "Astro", Orbit, "Naturaleza"],
  ["marca", "Marca", "Marca", Tag, "Cultura"],
  ["pelicula", "Película o serie", "Película", Clapperboard, "Cultura"],
  ["personaje", "Personaje famoso", "Personaje", Star, "Cultura"],
  ["cancion", "Canción", "Canción", Mic, "Cultura"],
  ["artista", "Cantante o banda", "Artista", Mic2, "Cultura"],
  ["videojuego", "Videojuego", "Videojuego", Gamepad2, "Cultura"],
  ["juego", "Juego", "Juego", Dices, "Cultura"],
  ["equipo", "Equipo de fútbol", "Equipo", Goal, "Cultura"],
  ["deporte", "Deporte", "Deporte", Trophy, "Cultura"],
  ["instrumento", "Instrumento", "Instrum.", Guitar, "Cultura"],
  ["idioma", "Idioma", "Idioma", Languages, "Otras"],
  ["cuerpo", "Parte del cuerpo", "Cuerpo", Hand, "Otras"],
  ["prenda", "Prenda de vestir", "Prenda", Shirt, "Otras"],
  ["emocion", "Emoción", "Emoción", Heart, "Otras"],
  ["empresa", "Empresa", "Empresa", Factory, "Otras"],
  ["elemento", "Elemento químico", "Elemento", FlaskConical, "Otras"],
  ["mueble", "Mueble", "Mueble", Armchair, "Otras"],
  ["vehiculo", "Vehículo", "Vehículo", Car, "Otras"],
  ["lugar", "Lugar", "Lugar", MapPin, "Otras"],
  ["postre", "Postre", "Postre", Cake, "Otras"],
  ["juguete", "Juguete", "Juguete", Puzzle, "Otras"],
  ["adjetivo", "Cualidad o adjetivo", "Cualidad", Feather, "Otras"],
  ["verbo", "Verbo", "Verbo", Repeat, "Otras"],
  ["dios", "Dios o diosa", "Dios", Sparkles, "Otras"],
  ["herramienta", "Herramienta", "Herram.", Wrench, "Otras"],
  ["electrodomestico", "Electrodoméstico", "Electrodom.", Refrigerator, "Otras"],
  ["calzado", "Calzado", "Calzado", Footprints, "Otras"],
];

export const GROUPS: Group[] = ["Clásicas", "Naturaleza", "Cultura", "Otras"];

export const CATEGORIES: Category[] = DEFS.map(([id, label, short, icon, group]) => ({
  id,
  label,
  short,
  icon,
  group,
  words: new Set(
    (WORDS[id] ?? "")
      .split(",")
      .map((w) => normalizeAnswer(w))
      .filter((w) => w.length > 1 && !w.includes("?")),
  ),
}));

export const CATEGORY_MAP: Record<string, Category> = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export const DEFAULT_CATEGORIES = ["nombre", "apellido", "fruta", "animal", "pais", "cosa"];
export const PRESET_VARIADO = ["nombre", "apellido", "ciudad", "profesion", "color", "comida", "animal"];
export const PRESET_TODAS = CATEGORIES.map((c) => c.id);

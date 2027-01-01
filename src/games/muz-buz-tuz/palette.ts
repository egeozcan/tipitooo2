import { C } from '../../kit'

/** The theatre: velvet, brass and footlights in front of a painted teal cloth. */
export const P = {
  velvet: '#5B2A86', fold: '#34154F', sheen: '#7A43A8', pit: '#2A1142',
  gold: '#F4B93E', goldDark: '#C98A1E', goldLight: '#FFE08A', light: '#FFE9A8',
  floor: '#B9743C', floorDark: '#95592B', floorLight: '#CE8B50',
  wood: '#E8B878', woodLight: '#F6D3A0', woodDark: '#BE8446',
  letter: '#3A1B57', smoke: '#FFF6E0', cloth: '#2F9196', clothRay: '#3AA3A6', clothDark: '#237A80',
  paper: '#FFF3D6', lilac: '#C5AFE6', banana: '#FFD335', bananaDark: '#EDA91F', flesh: '#FFF2C2',
  ice: '#C3EAF7', iceDark: '#8CCDE8', iceLight: '#EEFBFF', salt: '#FFFFFF', saltDark: '#D6DEEF', saltRim: '#6F93D2',
  elephant: '#9AA3BC', elephantDark: '#7C86A4', elephantLight: '#B9C1D5',
  chrome: '#DCE5EF', chromeDark: '#9DAEC4', battery: '#FF8A26', moon: '#FFDD63', moonDark: '#F2BC38',
  foal: '#D98F4C', foalDark: '#B56E32', foalLight: '#EDB277', tea: '#C8381C', teaLight: '#EE6A35',
  coil: '#EE3F3A', coilDark: '#A9222F', honey: '#F7A51C', honeyDark: '#D67E0B', honeyLight: '#FFCB57', honeyRim: '#A9580A',
  log: '#A9683A', logDark: '#84492A', logEnd: '#EBC089', shawl: '#DB2F72', shawlDark: '#AE1C58',
  stone: '#8F95A6', stoneDark: '#6F7488', stoneLight: '#AEB4C2', brow: '#1C1430', browLight: '#43325F',
  skin: '#F7CFA4', cape: '#2D3FA3', capeDark: '#202C7C',
} as const

/** Smoke, paper scraps and sparks out of the podium. */
export const SPARKS = [P.gold, P.light, C.pink, C.sky, P.smoke] as const

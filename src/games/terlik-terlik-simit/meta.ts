import type { GameMeta } from '../../kit'
import { printArt } from './objects'
const meta: GameMeta = { id: 'terlik-terlik-simit', title: 'Terlik Terlik Simit', say: 'Terlik Terlik Simit! Yola ne basalım?', skill: 'Örüntü ve sıralama', color: '#CFC8E0',
  icon: `<rect width="300" height="300" fill="#CFC8E0"/>`, sticker: `<g transform="translate(100 100) scale(1.3)">${printArt('baskan', true)}</g>` }
export default meta

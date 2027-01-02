import type { Song } from '../../kit'

/** Plucks and darbuka at walking pace: work is going on, nobody hurries. */
export const WORKSHOP: Song = {
  track: 'workshop', bpm: 104, root: 57, scale: [0, 2, 3, 5, 7, 9, 10], chords: [0, 0, 3, 4], bass: 'x..x....', arp: '..x..xx.', kick: 'x..x..x.', hat: '.x.x.x.x', lead: 0.14,
  insts: { arp: 'pluck', lead: 'kalimba', kick: 'darbuka', hat: 'shaker' }, vol: 0.9,
}

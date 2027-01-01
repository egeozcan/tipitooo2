import type { Cast } from '../../kit'

/** Everybody but Tipi who speaks. The keys are the same as in L. `misafir` is whichever pastry is on the counter. */
export const CAST: Cast = {
  misafir: { voice: 'child', style: 'round, sticky little pastry on the way to a party: gleeful, a bit vain, always about to giggle; dead serious about the silliest things' },
  ekler: { voice: 'granny', style: 'grand old lady of a cream puff family, theatrical shock, secretly delighted' },
  profiterol: { voice: 'tiny', style: 'very shy and breathless, tiny pause after the first word, hopeful at the end' },
  kurabiye: { voice: 'man', style: 'pompous, jolly gentleman in a tailcoat, overdoes the greeting' },
  cift: { voice: 'woman', style: 'bride and groom made of sugar, star-struck fashion victims, excited whisper that turns into a shout' },
}

export const L = {
  tipi: {
    start: 'Lokma düğüne gidiyor! Hadi, yuvarla bakalım!',
    roll: 'Üstünden yuvarla, şap diye yapışsın!',
    shelf: 'Raftan bir şey kap, önüne koy!',
    tug: 'Çek çıkar, başka yerine yapışsın!',
    noPrints: 'Aaa, iz yok! Önce neresi değecek?',
    gold: 'Tek turda giydir, altın şeker yağsın!',
    lift: 'Hazırsa kaldır, hop, tabağa koy!',
    wedding: 'Düğün başladı! Çevir tabağı, fır fır dönsünler!',
  },
  ekler: { hello: 'Ayol, düğüne böyle gidilir mi?' },
  profiterol: { hello: 'Şey… ben de gelsem olur mu?' },
  kurabiye: { hello: 'Merhabalar, merhabalar! Ben Kurabiye Bey!' },
  cift: { copy: 'Moda bu, moda!' },
  misafir: {
    bare: 'Dur, daha giyinmedim ki!',
    missed: 'Aaa, burama da yakıştı! Kalsın mı?',
    wish: {
      head: 'Şunu başıma konduruver, hadi!',
      face: 'Şunu burnuma tak, çok yakışır!',
      popo: 'Şunu popoma yapıştır! Evet evet, popoma!',
      feet: 'Şunu ayağıma geçir, ayaklarım buz gibi!',
    },
    gag: {
      hat: 'İyi akşamlar efendim!',
      bow: 'Pat pat pat! Motorum çalıştı, kaçılın!',
      shoes: 'Ay! Popoma kim tekme attı?',
      moustache: 'Kuyruğum çıktı, kuyruğum!',
      glasses: 'Arkama baktım, kimsecikler yok!',
      shoesOnHead: 'Ayakkabılarım nerede? Yoksa kafamda mı?',
    },
  },
} as const

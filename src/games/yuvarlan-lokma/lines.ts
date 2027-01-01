import type { Cast } from '../../kit'

/** Everybody but Tipi who speaks. The keys are the same as in L. `misafir` is Lokma or Profiterol; the two grown-ups have a voice, and so all their lines, of their own (see `linesOf`). */
export const CAST: Cast = {
  misafir: { voice: 'child', style: 'round, sticky little pastry on the way to a party: gleeful, a bit vain, always about to giggle; dead serious about the silliest things' },
  ekler: { voice: 'granny', style: 'grand old lady of a cream puff family, vain and theatrical, plays shocked and is secretly delighted by every silly thing' },
  profiterol: { voice: 'child', style: 'round little pastry, very shy and breathless, tiny pause after the first word, hopeful at the end' },
  kurabiye: { voice: 'man', style: 'pompous, jolly gentleman in a tailcoat, overdoes everything, dead serious about his own nonsense' },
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
  ekler: {
    hello: 'Ayol, düğüne böyle gidilir mi?',
    bare: 'Süslenmeden şuradan şuraya gitmem!',
    missed: 'Burası da pek şık oldu, ayol!',
    wish: {
      head: 'Şunu başıma oturtuver, yavrum!',
      face: 'Ayol, burnum boş kalmış! Şunu tak!',
      popo: 'Şunu popoma tak, o da süslensin!',
      feet: 'Şunu ayağıma giydiriver, dans edeceğim ayol!',
    },
    gag: {
      hat: 'Popom size selam söylüyor, efendim!',
      bow: 'Ayol, bana motor takmışlar! Tutun beni!',
      shoes: 'Aaa! Koskoca hanıma tekme atılır mı?',
      moustache: 'Kuyruklu hanımefendi oldum, bakın hele!',
      glasses: 'Popom yolu benden iyi görüyor, ayol!',
    },
  },
  profiterol: { hello: 'Şey… ben de gelsem olur mu?' },
  kurabiye: {
    hello: 'Merhabalar, merhabalar! Ben Kurabiye Bey!',
    bare: 'Dur dur! Beyefendiler süssüz gitmez!',
    missed: 'Buraya da yakıştı, pek havalı oldum!',
    wish: {
      head: 'Şunu başıma tak, tam beyefendi olayım!',
      face: 'Şunu burnuma tak! Yakışıklı mıyım?',
      popo: 'Şunu popoma tak! Gülmek yok ama!',
      feet: 'Şunu ayağıma tak, tıkır tıkır yürüyeyim!',
    },
    gag: {
      hat: 'Ben popomla bile kibar selam veririm!',
      bow: 'Düt düt! Motorlu kurabiye geliyor!',
      shoes: 'Kim tekmeledi beni? Ha, benmişim!',
      moustache: 'Bıyığım arkama kaçmış, yakalayın şunu!',
      glasses: 'Popom gözlük taktı, gazete okuyacak!',
    },
  },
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

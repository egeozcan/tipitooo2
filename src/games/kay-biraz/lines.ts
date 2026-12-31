import type { Cast } from '../../kit'

/** Everybody but Tipi who speaks. The keys are the same as in L. */
export const CAST: Cast = {
  babaanne: { voice: 'granny', style: 'warm, bustling hostess, a twinkle in her voice, always pouring tea' },
  dede: { voice: 'grandpa', style: 'blissfully half asleep, slow, sinking into the cushions with a sigh' },
  aile: { voice: 'woman', style: 'a cheerful aunt squeezed between relatives; laughing and breathless when shouting, a real whisper for the hush line' },
  misafir: { voice: 'man', style: 'polite relative getting up from a deep sofa with a little groan' },
  eniste: { voice: 'man', style: 'over-polite gentleman with a big bow tie, grand and fussy, bowing while he speaks' },
  komsu: { voice: 'man', style: 'sleepy neighbour in pyjamas, shy and a bit embarrassed' },
  sayan: { voice: 'child', style: 'a bouncy little cousin counting out loud, each number clear, proud and very short: half a second at most, no pause before or after' },
}

export const L = {
  tipi: {
    squash: 'Sıkış tıkış oldular! Çek koltuğun kolunu!',
    ring: 'Zile sen bas! Kaç misafir gelsin?',
    handover: 'Herkese birer minder lazım, hadi bakalım!',
    ready: 'Hazır mısın? Aç bakalım kapıyı!',
    coming: 'Dur dur, gelen var!',
    yenge: 'Büyük Yenge geldi! Şu eteğe bak!',
    listen: 'Dantele dokun, zil bir daha çalsın!',
    turned: 'Kol sıkıştı! Bas zile, boş minder kalmasın!',
    skirt: 'O eteğe bir minder yetmez ki!',
    twins: 'İkizlere tek minder yeter de artar!',
    gap: 'Aaa, Dede oracıkta uyuyakalmış! Kolu geri it!',
    fit: 'Cuk oturdu!',
    repaired: 'Oh be, herkes sığdı!',
    count: 'Minderlere dokun, hep beraber sayalım!',
    photo: 'Koltuğu çektin, şimdi de fotoğraf çek!',
    faces: 'Dokun da komik komik baksınlar!',
    push: 'Hadi, kolu içeri it!',
    slam: 'Bir damla çay bile dökülmedi!',
    again: 'Aaa, yine gelmişler! Aç kapıyı!',
    doily: 'Her şeyin danteli var, bir Dede\'nin yok!',
  },
  babaanne: {
    kitchen: 'Börekler hazır, koşun mutfağa!',
    lace: 'Cama dantel astım! Kulağın zilde olsun!',
    where: 'Eee, peki ben nereye oturayım?',
    feet: 'Ayaklar havaya! Kaç minder olmuş bakalım?',
  },
  dede: { mine: 'Oh, koltuk bana kaldı.' },
  aile: { budge: 'Kay biraz! Kay biraz!', hush: 'Şşş, Dede uyuyor.' },
  misafir: { leaving: 'Ben bir mutfağa bakayım.' },
  eniste: { lands: 'Aman aman, hiç kalkmayın!' },
  komsu: { lands: 'Ben komşuyum, azıcık şeker isteyecektim.' },
  sayan: { n: ['Bir!', 'İki!', 'Üç!', 'Dört!', 'Beş!', 'Altı!', 'Yedi!', 'Sekiz!', 'Dokuz!', 'On!'] },
} as const

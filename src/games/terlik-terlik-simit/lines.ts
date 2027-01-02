import type { Cast } from '../../kit'

/** Everybody but Tipi who speaks. The keys are the same as in L. */
export const CAST: Cast = {
  cocuk: { voice: 'child', style: 'gap-toothed boy chanting a skipping rhyme out of a window, bouncy, in strict rhythm, a short pause at every comma' },
  dudu: { voice: 'woman', style: 'steamroller driver, completely deadpan, dry, unhurried, never smiles; everything is routine to her' },
  baskan: { voice: 'man', style: 'pompous small-town mayor, grand ribbon-cutting voice, vain, easily flattered, secretly a big child' },
}

export const L = {
  tipi: {
    push: 'Silindiri it bakalım!',
    plug: 'Seç birini, tak silindire!',
    goOn: 'Yol böyle gelmiş, böyle gitsin!',
    joined: 'Yollar birleşti, boya geliyor!',
    daft: ['Ay, bu ne komik yol böyle!', 'Bu yolun kafası karışmış!'],
    empty: 'Şu boş deliğe ne taksak?',
    hop: 'Burası hop, boş kalsın!',
    swap: 'Hem sür hem değiştir bakalım!',
    smooth: 'Oh, kaymak gibi oldu!',
    own: 'Canın ne isterse onu tak!',
    rope: 'İpi çek, Başkan gelsin!',
    stuck: 'Eyvah, Başkan yapıştı!',
    runaway: 'Ne bulursan at silindire!',
    faces: 'Yüzlere dokun bakalım!',
    cat: 'Kedi Hanım da imzasını attı!',
    street: 'Bak, senin yolun yerinde duruyor!',
  },
  cocuk: {
    A: 'Terlik, terlik, terlik!',
    AB: 'Terlik, simit, terlik, simit!', CD: 'Balık, el, balık, el!',
    AAB: 'Terlik, terlik, simit!', BBC: 'Simit, simit, balık!', CDD: 'Balık, el, el!',
    ABC: 'Terlik, simit, balık!', DCA: 'El, balık, terlik!',
    A_A: 'Terlik, hop, terlik!', B_C: 'Simit, hop, balık!',
    mayor: 'Terlik, terlik, Başkan!',
  },
  dudu: {
    cat: 'Müsaadenizle, Kedi Hanım!',
    small: 'Silindir küçük geldi, idare edeceğiz artık.',
    tapped: 'Ben şaka yapmam, yol yaparım.',
    never: 'Ömrümde böyle yol görmedim.',
    brakes: 'Frenler tutmuyor, Başkanım!',
  },
  baskan: {
    admire: 'Vay, ne şahane silindir! Bir yakından bakayım.',
    wary: 'Bu sefer yaklaşmam, uzaktan bakarım!',
    stuck: 'Yapıştım kaldım ben buraya!',
    me: 'Aaa! Bu… ben miyim?',
    handsome: 'Ne yakışıklı yol olmuş bu!',
    cut: 'Buyur, kurdeleyi sen kes!',
    open: 'Yolumuz açıldı, güle güle kullanın!',
  },
} as const

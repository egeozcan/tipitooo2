import type { Cast } from '../../kit'

/**
 * Everybody but Tipi who speaks. The keys are the same as in L.
 * Hüsmen has two voices: his grave one, and `civik`, the toddler's that slips out of whoever is up in the air.
 */
export const CAST: Cast = {
  saziye: { voice: 'woman', style: 'ticket seller with a perfect poker face: bone dry, slow, a little bored, never a smile in the voice' },
  husmen: { voice: 'giant', style: 'enormous wrestler, terribly solemn and dignified, clearing his throat after an embarrassing squeal' },
  civik: { voice: 'tiny', style: 'a huge man who suddenly squeals like a delighted toddler on a trampoline, breathless and very high' },
  dursun: { voice: 'man', style: 'big worried softie, whining a little, anxious about his lolly' },
  minik: { voice: 'grandpa', style: 'the smallest wrestler with the deepest voice: proud, pompous, pleased with his own surprise' },
}

export const L = {
  tipi: {
    pull: 'Hamuru çek çek… hop, bırak!',
    push: 'Hamuru bastır, Dursun saklansın!',
    little: 'Azıcık çek, şeker cup diye atlasın!',
    top: 'Çan taa tepede! Çek çekebildiğin kadar!',
    who: 'Bak bakalım, kim ne istiyor?',
    cross: 'Çan çaldı mı, hop, bastır hamuru!',
    back: 'Aaa, teker bu sefer ters dönüyor!',
    open: 'Bu teker senin! Nasıl istersen öyle!',
  },
  saziye: {
    wait: 'Geliyor… geliyor… geliyooor!',
    hill: 'Pat pat! Oldu sana tepecik!',
    never: 'Ben hiç gülmem, boşuna bekleme!',
    bake: 'Nar gibi pişirip asalım mı?',
  },
  husmen: {
    ahem: 'Öhöm! Pehlivan dediğin ciddi olur!',
    pulled: 'Pehlivan çekilmez, hamur çekilir!',
  },
  civik: {
    hoppa: 'Hoppaaa! Daha yükseğe!',
    again: 'Bir daha! Bir daha!',
  },
  dursun: {
    hide: 'Martı dondurmamı kapacak, sakla beni!',
    lick: 'Dur, yalama! O benim dondurmam!',
    finger: 'Tüh! Bir parmak kaldı!',
    bell: 'Ay! Çanı da götürmüşüm!',
  },
  minik: {
    reveal: 'Ce-eee! Ben hep buradaydım ki!',
    peek: 'Ce-eee!',
    umbrella: 'Sıkı tutunun, şemsiye bende!',
  },
} as const

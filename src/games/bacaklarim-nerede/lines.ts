import type { Cast } from '../../kit'

/** Everybody but Tipi who speaks. The keys are the same as in L. */
export const CAST: Cast = {
  suna: { voice: 'child', style: 'plucky seven-year-old cyclist, always a little out of breath; indignant first, then triumphant' },
  riza: { voice: 'man', style: 'good-natured engine driver who is half steam engine, puffing, rolling his words in the rhythm of the wheels' },
  naciye: { voice: 'woman', style: 'warm, loud, quick-witted gözleme cook in her fifties; scolds and laughs in the same breath, whispers like a schoolgirl when she plots' },
  ece: { voice: 'tiny', style: 'tiny quick skater, breathless with delight' },
  can: { voice: 'child', style: 'dreamy, laid-back boy skater, easy and slightly amused' },
  cocuk: { voice: 'child', style: 'a child on television calling to the neighbour one floor down, sing-song like the old nursery rhyme' },
  usta: { voice: 'grandpa', style: 'solemn repairman with a big moustache, deadpan, slow, very sure of himself; never sounds surprised' },
  topuzlu: { voice: 'granny', style: 'bored old lady with a bun looking into a shop window, unimpressed; at the very end relieved and pleased' },
  kasketli: { voice: 'man', style: 'baffled passer-by scratching his head, a long wondering aaa' },
}

export const L = {
  tipi: {
    swap: 'Tut şu televizyonu, öbürünün yerine koy!',
    whose: 'Kimin bacağı kimde acaba?',
    same: 'Bak, ikisi birden zıpladı! Aynı kişi bunlar!',
    here: 'Hadi, bunu şuraya koyalım!',
    pan: 'Naciye\'ye dokun, gözleme uçsun!',
    last: 'Gözlemeye en son kim dokunacak?',
    mix: 'Karıştır da herkes şaşırsın!',
  },
  suna: { where: 'Bacaklarım nerede?', found: 'İşte bacaklarım!', mine: 'Olmaz, bunlar benim bacaklarım!' },
  riza: { where: 'Tekerleklerim nerede?', found: 'İşte tekerleklerim!', mine: 'Olmaz, tekerlek bana lazım!' },
  naciye: {
    found: 'Oh, geldi benim bacaklar!',
    mine: 'Vermem, bunlar benim!',
    bike: 'Ben bisiklete binmeyi bilmem ki!',
    skate: 'Ay, kayıyorum! Tutun beni!',
    head: 'Hop hop, kafama basma!',
    plan: 'Şşt! Gözlemeyi ustaya böyle konduralım mı?',
  },
  ece: { found: 'Buldum, bacaklarım burada!', mine: 'Hop, onlar benim!' },
  can: { found: 'Heh, şimdi oldu!', mine: 'Benimkiler bana yeter!', train: 'Tren mi oldum ben?' },
  cocuk: { hello: 'Komşu komşu, hu hu!' },
  usta: {
    proud: 'İşi ustasına bırak, bir pat yeter!',
    order: 'Ben gözleme söylemedim ki!',
    choose: 'İki televizyon daha mı, vitrin mi?',
    cheese: 'Hmm… Peynirliymiş.',
    close: 'Dükkânı kapatalım mı?',
  },
  topuzlu: { bored: 'Eee? Her şey yerli yerinde.', phew: 'Oh, benimkiler yerinde!' },
  kasketli: { what: 'Aaa, bu ne böyle?' },
} as const

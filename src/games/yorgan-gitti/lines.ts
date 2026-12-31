import type { Cast } from '../../kit'

export const CAST: Cast = {
  nuriye: { voice: 'granny', style: 'talks in her sleep: drowsy, mumbling, blissfully unaware, dreaming of a minibus ride; warm and round when she wakes' },
  pamuk: { voice: 'child', style: 'eager little apprentice under a wobbling pile of quilts, out of breath, proud of every catch' },
  yassi: { voice: 'tiny', style: 'one of the squashed things that popped out of the quilt: relieved, giddy, gasping for air' },
  nimet: { voice: 'woman', style: 'indignant lady customer in the middle of a tug of war, theatrical, never nasty' },
  hikmet: { voice: 'man', style: 'stiff, over-polite gentleman customer, equally stubborn, mock dignity' },
}

export const L = {
  tipi: {
    pull: 'Yorganı tut, hop diye çekiver!',
    slept: 'Uyanmadı bile!',
    fast: 'Korkma, uyanmaz! Hızlı çek, hop!',
    peace: 'Yorgan gitti, kavga bitti!',
    midair: 'Havada kaldı!',
    ceiling: 'Aaa, kule tavanı delmiş!',
    build: 'Altına kimi koyalım?',
    remember: 'Tanıdın mı? Bu senin kulen!',
    dream: 'Rüyasına kim girmiş? Bul bakalım!',
    muddled: 'Bunlar sırayı karıştırmış, düzeltiver!',
    pin: 'Yatak da gitsin mi? Çengelli iğneyi aç!',
    mattress: 'Hadi, yatağı da çek gitsin!',
    seat: 'Kimin üstüne otursun?',
    again: 'Aaa, yine uyuyakaldı!',
  },
  nuriye: {
    stop: 'Durakta inecek var…',
    slow: 'Aman şoför bey, yavaş…',
    there: 'Ne o, geldik mi?',
    slept: 'Oh, ne güzel uyumuşum!',
  },
  pamuk: { mine: 'Bende, bende!' },
  yassi: {
    relief: 'Oh, dünya varmış!',
    flat: 'Pide gibi olmuşum!',
    joined: 'Dayanamadık, girdik!',
  },
  nimet: { mine: 'Bu yorgan benim!' },
  hikmet: { mine: 'Hayır efendim, benim!' },
} as const

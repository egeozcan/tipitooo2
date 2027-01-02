import type { Cast } from '../../kit'

/** Everybody but Tipi who speaks. `patates` is whichever potato has something to say. */
export const CAST: Cast = {
  tellak: { voice: 'man', style: 'old-school bath attendant, bone-dry and unmoved by anything, calls out like a market crier who is half asleep; grave, low, never laughs' },
  patates: { voice: 'tiny', style: 'little giggly potato, squeaky and quick, overjoyed about everything, slightly echoing as in a tiled bathroom' },
}

export const L = {
  tipi: {
    start: 'Şu çamurluları bir güzel yıkayalım!',
    again: 'Eski hamam, yeni patates!',
    pull: 'Hadi, çek ipi!',
    share: 'Bak bakalım, çamurluların hepsi ne takmış?',
    both: 'Bul bakalım, kimler ikisini de takmış?',
    crossed: 'Aaa, üstünü çizmişler! Takmayanlar insin!',
    dress: 'Gel, ona da bir şey takalım!',
    oneRope: 'Tek ip yeter mi acaba?',
    stayUp: 'Temizler yukarıda kalsın, olur mu?',
    star: 'Tek ip yetti, hepsi indi!',
    three: 'Üçü de tertemiz!',
    four: 'Dördü de tertemiz!',
    play: 'Hadi, istediğini istediğine tak!',
    whoIsLeft: 'Peki, kim çamurlu kaldı?',
    wipe: 'Köpükleri sil bakalım, kimler çıkacak?',
    door: 'Oynamaya doyunca kapıya dokun!',
  },
  tellak: {
    with: { hat: 'Şapkalılar, hop!', glasses: 'Gözlüklüler, hop!', moustache: 'Bıyıklılar, hop!', bow: 'Papyonlular, hop!', flower: 'Çiçekliler, hop!' },
    without: { hat: 'Şapkasızlar, hop!', glasses: 'Gözlüksüzler, hop!', moustache: 'Bıyıksızlar, hop!', bow: 'Papyonsuzlar, hop!', flower: 'Çiçeksizler, hop!' },
    both: 'İkisini de takanlar, hop!',
    everybody: 'Herkes, hop!',
    done: 'Sıhhatler olsun!',
    meToo: 'Bana da sıhhatler olsun!',
    bye: 'Güle güle, yine bekleriz!',
  },
  patates: {
    more: 'Bir daha!',
    usToo: 'Biz de isteriz!',
    phew: 'Oh be!',
    itchy: 'Hart hart, çok kaşınıyorum!',
    clean: 'Ben zaten temizim ki!',
    theRope: 'Beni değil, ipi çek!',
    andMe: 'Ya ben? Bende hiçbir şey yok!',
    forgot: 'Ya ben? Beni unuttunuz!',
    oneOfUs: 'Artık sen de bizdensin!',
    sameTeam: 'Hepimiz aynı takımdayız!',
    lovely: 'Oh, mis gibi olduk!',
  },
} as const

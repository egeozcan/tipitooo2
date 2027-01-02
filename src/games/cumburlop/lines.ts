import type { Cast } from '../../kit'

export const CAST: Cast = {
  nine: { voice: 'granny', style: 'brisk, sporty, utterly unimpressed by heights; asks the bow question like a prima ballerina' },
  halit: { voice: 'man', style: 'very slow and long-winded, his voice arrives as late as he does' },
  topac: { voice: 'woman', style: 'jolly, round, dizzy but sure she is right' },
  amca: { voice: 'man', style: 'grumbling, pretends to be annoyed, secretly enjoys it' },
  defne: { voice: 'child', style: 'shy little girl, admits it almost in a whisper' },
}

export const L = {
  tipi: {
    first: 'Resmi as, sonra dürt Nine\'yi!',
    more: 'Her deliğe bir resim, hadi bakalım!',
    takla: 'Bu delik tepetaklak! As bakalım bir takla!',
    // Said after the first miss of step 6: two holes are upside down, but one somersault is enough.
    stays: 'Takladan sonra hep tepetaklak kalır!',
    few: 'Resim az, delik çok! Ne yapsak?',
    carryOn: 'Bak, resim yoksa öylece kalıyor!',
    which: 'Bir kanca boş kalacak ama hangisi?',
    muddle: 'Bunları Halit asmış, azıcık karıştırmış!',
    blank: 'Bu kâğıt bomboş! Ne işe yarar acaba?',
    own: 'Bu delikleri sen açmıştın, hatırladın mı?',
    miss: 'Aaa, sığmadı! Değiştir resmi, bir daha dürt!',
    // The same, where no picture hangs that could be changed.
    bare: 'Aaa, sığmadı! Boş kancaya bir resim as!',
    drop: 'Koca damla havada kaldı! Dürt de düşsün!',
    show: 'Kâğıtlar bomboş! Canın ne isterse onu as!',
  },
  nine: {
    lolly: 'Kim koydu bu dondurmayı kafama?',
    bow: 'Nasıl, bale eteğim yakışmış mı?',
  },
  halit: { feet: 'Ayaklarım geldi, ben hâlâ yoldayım!' },
  topac: { spin: 'Ben dönmüyorum ki, siz dönüyorsunuz!' },
  amca: {
    soup: 'Gazetem çorbaya döndü yahu!',
    close: 'Yağmur mağmur yok, kapatın şunları!',
    jump: 'Zaten sırılsıklam olduk, biz de atlayalım bari!',
    parasol: 'Şemsiyeyi kapatırsan havuz da kapanır!',
    tea: 'Havuz çay olmuş! Hani bunun şekeri?',
  },
  defne: { mine: 'Şey… o dondurma benimdi.' },
} as const

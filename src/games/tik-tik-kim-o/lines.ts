import type { Cast } from '../../kit'

/** Everybody but Tipi who speaks. `komsu` is any neighbour: heard through the door before one can tell who it is. */
export const CAST: Cast = {
  komsu: { voice: 'woman', style: 'nosy, cheerful cartoon neighbour shouting through a closed door; squeaky and sing-song, could be a man or a woman' },
  kamil: { voice: 'man', style: 'jolly, embarrassed and dripping wet, a little out of breath, foam on his lips' },
  hacer: { voice: 'granny', style: 'tough little weightlifting granny, hearty and loud, puffing under a barbell' },
  ikizler: { voice: 'man', style: 'utterly deadpan office man, flat and stiff, not a trace of a smile' },
  tahsin: { voice: 'man', style: 'big proud cook, mock-offended, rolling voice behind a huge moustache' },
  belma: { voice: 'woman', style: 'scatterbrained young painter, giggling at herself' },
  orhan: { voice: 'grandpa', style: 'very long thin man unfolding himself, slow, creaky, unhurried' },
}

export const L = {
  tipi: {
    knock: 'Kapıyı çal bakalım!',
    ball: 'Topu yukarı it, çıkalım üst kata!',
    copy: 'Önce bir dinle, sonra aynısını çal!',
    slow: 'Acele yok, arada azıcık bekle!',
    invent: 'Bize gizli bir tık tık uydur!',
    keep: 'Beğendin mi? Bir kere çal, kalsın!',
    arrived: 'Geldiler! Bir kere çal, açılsın!',
    open: 'Bir kere çal, açılsın!',
    judge: 'Dinle bakalım, bu bizim tık tık mı?',
    teach: 'Hadi, sen çal da öğrensin!',
    nobody: 'Kimse yok! E, kim çaldı kapıyı?',
    chick: 'Aaa, civciv çıktı! Kime benziyor bu?',
    chicks: 'Aaa, iki civciv çıktı! Kime benziyor bunlar?',
    end: 'Tık tık çaldın, bütün apartmanı hoplattın!',
  },
  komsu: {
    who: 'Kim o?',
    coming: 'Dur dur, geldim geldim!',
    another: 'Hadi, bir de başka türlü çal!',
    exact: 'Tıpkısının aynısını çaldın!',
    extra: 'Bir tane fazla kaçtı, olsun!',
    party: 'Parti mi var? Ben de geliyorum!',
    bell: 'Zil bozuk, sen kapıyı çal!',
    slipper: 'Terlik vereyim mi?',
    secret: 'Aaa, bizim gizli tık tık!',
    didThat: 'E, ben de öyle çaldım ya!',
    learned: 'Haa, demek böyleymiş!',
  },
  kamil: { hello: 'Duştaydım, kusura bakma!', hatch: 'Buyurun?' },
  hacer: { hello: 'Elim dolu, ayağımla açtım!' },
  ikizler: { hello: 'Biz çok ciddiyiz, hiç gülmeyiz.' },
  tahsin: { hello: 'Ne tavası? Şapkam o benim!' },
  belma: { hello: 'Kapıyı boyuyordum, kendimi boyamışım!' },
  orhan: { hello: 'Dur, daha bitmedim!' },
} as const

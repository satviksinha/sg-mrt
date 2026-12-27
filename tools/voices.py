#!/usr/bin/env python3
"""Makes every announcement in audio/ with the Kokoro voice model (Apache 2.0). No recordings are used.
  <kokoro venv>/bin/python tools/voices.py [part of a clip name ...]    all clips when no name is given
Needs kokoro_onnx, soundfile, numpy, and ffmpeg. Sounds are written as phonemes, so no name depends on spelling.
Letters of the phoneme set: A=ay in day, I=i in line, W=ow in now, Q=o in go, Y=oy; a=short a, ɑː=long a; ˈ goes before the vowel."""
import sys, os, json, re, subprocess, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = ROOT+'/audio'; CACHE = os.path.expanduser('~/.cache/hyperframes/tts/')
# English and Malay: a blend of two stock British voices, picked for pitch, liveliness and pace (measured figures in docs/notes/people-sound.md). Not modelled on a person.
LADY = {'bf_alice': .6, 'bf_isabella': .4}
EN, ZH, MS, TA = 'lady', 'zf_xiaoxiao', 'lady', 'hf_beta'

# how each station is said in Singapore
SAY = dict(l.split('|') for l in """
jurong-east|ʤˈuːɹɒŋ ˈiːst
bukit-batok|bˈuːkɪt bˈɑːtɒk
bukit-gombak|bˈuːkɪt ɡˈɒmbak
choa-chu-kang|ʧwˈɑː ʧˈuː kˈaŋ
yew-tee|jˈuː tˈiː
kranji|kɹˈanʤi
marsiling|mˈɑːsɪlɪŋ
woodlands|wˈʊdlənz
admiralty|ˈadməɹəlti
sembawang|sˈɛmbəwˌaŋ
canberra|kˈanbɹə
yishun|jˈiːʃʊn
khatib|kˈɑːtɪb
yio-chu-kang|jˈQ ʧˈuː kˈaŋ
ang-mo-kio|ˈaŋ mˈQ kjˈQ
bishan|bˈiːʃan
braddell|bɹˈadəl
toa-payoh|tˈQə pˈɑːjQ
novena|nQvˈiːnə
newton|njˈuːtən
orchard|ˈɔːʧəd
somerset|sˈʌməsɛt
dhoby-ghaut|dˈQbi ɡˈɔːt
city-hall|sˈɪti hˈɔːl
raffles-place|ɹˈafəlz plˈAs
marina-bay|məɹˈiːnə bˈA
marina-south-pier|məɹˈiːnə sˈWθ pˈɪə
pasir-ris|pˈɑːsə ɹˈɪs
tampines|tˈampɪnˌiːz
simei|sˈiːmA
tanah-merah|tˈɑːnə mˈɛːɹə
bedok|bədˈɒk
kembangan|kəmbˈaŋən
eunos|jˈuːnQs
paya-lebar|pˈɑːjə lˈɛbɑː
aljunied|ˈalʤuːnˌiːd
kallang|kˈɑːlaŋ
lavender|lˈavəndə
bugis|bˈuːɡɪs
tanjong-pagar|tˈanʤɒŋ pˈɑːɡɑː
outram-park|ˈuːtɹəm pˈɑːk
tiong-bahru|tˈiːɒŋ bˈɑːɹuː
redhill|ɹˈɛdhɪl
queenstown|kwˈiːnztWn
commonwealth|kˈɒmənwɛlθ
buona-vista|bwˈQnə vˈɪstə
dover|dˈQvə
clementi|klɪmˈɛnti
chinese-garden|ʧIniːz ɡˈɑːdən
lakeside|lˈAksId
boon-lay|bˈuːn lˈA
pioneer|pˌIənˈɪə
joo-koon|ʤˈuː kˈuːn
gul-circle|ɡˈʌl sˈɜːkəl
tuas-crescent|tˈuːas kɹˈɛsənt
tuas-west-road|tˈuːas wˈɛst ɹˈQd
tuas-link|tˈuːas lˈɪŋk
expo|ˈɛkspQ
changi-airport|ʧˈaŋi ˈɛːpɔːt
harbourfront|hˈɑːbəfɹʌnt
chinatown|ʧˈInətWn
clarke-quay|klˈɑːk kˈiː
little-india|lˈɪtəl ˈɪndiə
farrer-park|fˈaɹə pˈɑːk
boon-keng|bˈuːn kˈɛŋ
potong-pasir|pˈQtɒŋ pˈɑːsɪə
woodleigh|wˈʊdli
serangoon|sˈɛɹəŋɡˌuːn
kovan|kˈQvan
hougang|hˈWɡaŋ
buangkok|bwˈaŋkɒk
sengkang|sˈɛŋkaŋ
punggol|pˈɒŋɡɒl
punggol-coast|pˈɒŋɡɒl kˈQst
promenade|pɹˌɒmənˈɑːd
nicoll-highway|nˈɪkəl hˈIwA
stadium|stˈAdiəm
mountbatten|mWntbˈatən
dakota|dəkˈQtə
macpherson|məkfˈɜːsən
tai-seng|tˈI sˈɛŋ
bartley|bˈɑːtli
lorong-chuan|lˈɒɹɒŋ ʧwˈɑːn
marymount|mˈɛːɹimWnt
caldecott|kˈɔːldəkɒt
botanic-gardens|bətˈanɪk ɡˈɑːdənz
farrer-road|fˈaɹə ɹˈQd
holland-village|hˈɒlənd vˈɪlɪʤ
one-north|wˌʌn nˈɔːθ
kent-ridge|kˈɛnt ɹˈɪʤ
haw-par-villa|hˈɔː pˈɑː vˈɪlə
pasir-panjang|pˈɑːsɪə pˈanʤaŋ
labrador-park|lˈabɹədɔː pˈɑːk
telok-blangah|tˈɛlɒk blˈaŋə
keppel|kˈɛpəl
cantonment|kantˈɒnmənt
prince-edward-road|pɹˈɪns ˈɛdwəd ɹˈQd
bayfront|bˈAfɹˌʌnt
bras-basah|bɹˈɑːs bˈɑːsɑː
esplanade|ˌɛspləˈnAd
bukit-panjang|bˈuːkɪt pˈanʤaŋ
cashew|kˈaʃuː
hillview|hˈɪlvjuː
hume|hjˈuːm
beauty-world|bjˈuːti wˈɜːld
king-albert-park|kˈɪŋ ˈalbət pˈɑːk
sixth-avenue|sˈɪksθ ˈavənjuː
tan-kah-kee|tˈan kˈɑː kˈiː
stevens|stˈiːvənz
rochor|ɹˈQʧɔː
downtown|dWntˈWn
telok-ayer|tˈɛlɒk ˈIə
fort-canning|fˈɔːt kˈanɪŋ
bencoolen|bɛnkˈuːlən
jalan-besar|ʤˈɑːlan bəsˈɑː
bendemeer|bˈɛndəmˌɪə
geylang-bahru|ɡˈAlaŋ bˈɑːɹuː
mattar|mˈatɑː
ubi|ˈuːbi
kaki-bukit|kˈɑːki bˈuːkɪt
bedok-north|bədˈɒk nˈɔːθ
bedok-reservoir|bədˈɒk ɹˈɛzəvwɑː
tampines-west|tˈampɪnˌiːz wˈɛst
tampines-east|tˈampɪnˌiːz ˈiːst
upper-changi|ˈʌpə ʧˈaŋi
xilin|ʃˈiːlɪn
sungei-bedok|sˈʊŋI bədˈɒk
woodlands-north|wˈʊdlənz nˈɔːθ
woodlands-south|wˈʊdlənz sˈWθ
springleaf|spɹˈɪŋliːf
lentor|lˈɛntɔː
mayflower|mˈAflWə
bright-hill|bɹˈIt hˈɪl
upper-thomson|ˈʌpə tˈɒmsən
napier|nˈApɪə
orchard-boulevard|ˈɔːʧəd bˈuːləvɑːd
great-world|ɡɹˈAt wˈɜːld
havelock|hˈavlˌɒk
maxwell|mˈakswɛl
shenton-way|ʃˈɛntən wˈA
gardens-by-the-bay|ɡˈɑːdənz bI ðə bˈA
tanjong-rhu|tˈanʤɒŋ ɹˈuː
katong-park|kˈɑːtɒŋ pˈɑːk
tanjong-katong|tˈanʤɒŋ kˈɑːtɒŋ
marine-parade|məɹˈiːn pəɹˈAd
marine-terrace|məɹˈiːn tˈɛɹəs
siglap|sˈɪɡlˌap
bayshore|bˈAʃɔː
bedok-south|bədˈɒk sˈWθ
south-view|sˈWθ vjˈuː
keat-hong|kˈiːt hˈɒŋ
teck-whye|tˈɛk wˈI
phoenix|fˈiːnɪks
petir|pətˈɪə
pending|pˈɛndɪŋ
bangkit|bˈaŋkɪt
fajar|fˈɑːʤɑː
segar|səɡˈɑː
jelapang|ʤəlˈɑːpaŋ
senja|sˈɛnʤɑː
compassvale|kˈʌmpəsvAl
rumbia|ɹˈʊmbiə
bakau|bˈɑːkW
kangkar|kˈaŋkɑː
ranggung|ɹˈaŋɡʊŋ
cheng-lim|ʧˈɛŋ lˈɪm
farmway|fˈɑːmwA
kupang|kˈuːpaŋ
thanggam|tˈaŋɡam
fernvale|fˈɜːnvAl
layar|lˈɑːjɑː
tongkang|tˈɒŋkaŋ
renjong|ɹˈɛnʤɒŋ
cove|kˈQv
meridian|məɹˈɪdiən
coral-edge|kˈɒɹəl ˈɛʤ
riviera|ɹˌɪviˈɛːɹə
kadaloor|kˌadəlˈʊə
oasis|QˈAsɪs
damai|dˈɑːmI
sam-kee|sˈam kˈiː
teck-lee|tˈɛk lˈiː
punggol-point|pˈɒŋɡɒl pˈYnt
samudera|samˈuːdəɹə
nibong|nˈiːbɒŋ
sumang|sˈuːmaŋ
soo-teck|sˈuː tˈɛk
""".strip().split('\n'))

# the voice adds a stray vowel to the end of some names at the usual speed; these come out clean
SPEED = {'khatib': 1.08, 'queenstown': 1.06, 'thanggam': 1.04, 'soo-teck': 1.04, 'bencoolen': .92, 'macpherson': .94, 'hume': .95}
CH, CN = 'ʧˈAnʤ at ðɪs stˈAʃən, fɔː ', 'ʧˈAnʤ at ðə nˈɛkst stˈAʃən, fɔː '
LINE = {'NS': 'ðə nˈɔːθ sˈWθ lˈIn', 'EW': 'ði ˈiːst wˈɛst lˈIn', 'NE': 'ðə nˈɔːθ ˈiːst lˈIn', 'CC': 'ðə sˈɜːkəl lˈIn', 'DT': 'ðə dˈWntWn lˈIn', 'TE': 'ðə tˈɒmsən ˈiːst kˈQst lˈIn',
  'BP': f'ðə {SAY["bukit-panjang"]} ˈɛl ˈɑː tˈiː', 'SK': f'ðə {SAY["sengkang"]} ˈɛl ˈɑː tˈiː', 'PG': f'ðə {SAY["punggol"]} ˈɛl ˈɑː tˈiː'}
NAME = {'NS': 'North South Line', 'EW': 'East West Line', 'NE': 'North East Line', 'CC': 'Circle Line', 'DT': 'Downtown Line', 'TE': 'Thomson-East Coast Line', 'BP': 'Bukit Panjang LRT', 'SK': 'Sengkang LRT', 'PG': 'Punggol LRT'}

# Mandarin from pinyin with tone numbers
def zh(s):
  I = {'b': 'p', 'p': 'pʰ', 'm': 'm', 'f': 'f', 'd': 't', 't': 'tʰ', 'n': 'n', 'l': 'l', 'g': 'k', 'k': 'kʰ', 'h': 'x', 'j': 'ʨ', 'q': 'ʨʰ', 'x': 'ɕ', 'zh': 'ꭧ', 'ch': 'ꭧʰ', 'sh': 'ʂ', 'r': 'ɻ', 'z': 'ʦ', 'c': 'ʦʰ', 's': 's', '': ''}
  F = {'a': 'a@', 'ai': 'a@i', 'an': 'a@n', 'ang': 'a@ŋ', 'ao': 'au@', 'e': 'ɤ@', 'ei': 'e@i', 'en': 'ə@n', 'eng': 'ə@ŋ', 'i': 'i@', 'ia': 'ja@', 'ian': 'jɛ@n', 'iang': 'ja@ŋ', 'iao': 'jau@', 'ie': 'je@', 'in': 'i@n', 'ing': 'i@ŋ', 'iu': 'jou@', 'o': 'wo@', 'ong': 'ʊ@ŋ', 'ou': 'ou@', 'u': 'u@', 'ua': 'wa@', 'uan': 'wa@n', 'uang': 'wa@ŋ', 'ui': 'we@i', 'un': 'wə@n', 'uo': 'wo@', 'v': 'y@', 've': 'ɥe@', 'van': 'ɥɛ@n', 'vn': 'y@n', 'ii': 'ɨ@'}
  T, out = {'1': '→', '2': '↗', '3': '↓', '4': '↘', '5': ''}, []
  for w in s.split():
    r = ''
    for py, t, p in re.findall(r'([a-z]+)(\d)([,.]?)', w):
      m = re.match(r'(zh|ch|sh|[bpmfdtnlgkhjqxrzcs]?)(.*)', {'yi': 'i', 'yuan': 'van', 'yue': 've', 'you': 'iu', 'yin': 'in', 'yong': 'iong', 'wu': 'u', 'wo': 'uo', 'wei': 'ui', 'wan': 'uan', 'wai': 'uai'}.get(py, py)); a, b = m[1], m[2]
      if a in ('zh', 'ch', 'sh', 'r', 'z', 'c', 's') and b == 'i': b = 'ii'
      if a in ('j', 'q', 'x') and b.startswith('u'): b = 'v'+b[1:]
      r += I[a]+F[b].replace('@', T[t])+p
    out.append(r)
  return ' '.join(out)

# Tamil: this voice cannot say ள (it comes out as ல, and kollungal then sounds like the word for "kill") and is unsure of ழ, so no Tamil line may use ள, ழ or ண.
SAFE_TA = 'pˈɑːðukɑːpːɪrkˌɑːɡə, '
FIX = { # name: (what it says, phonemes, voice, speed)
  'door': ('Doors are closing.', 'dˈɔːz ɑː klˈQzɪŋ.', EN, 1.1), 'door2': ('Doors closing.', 'dˈɔːz klˈQzɪŋ.', EN, 1.05), 'door-sk': ('Doors closing. Please stand clear of doors.', 'dˈɔːz klˈQzɪŋ. plˈiːz stˈand klˈɪəɹ əv dˈɔːz.', EN, .95), 'hold-sk': ('Please hold on to the handrail. Thank you.', 'plˈiːz hˈQld ˈɒn tə ðə hˈandɹˌAl. θˈaŋk juː.', EN, .95),
  'lean': ('Please do not lean against the train doors.', 'plˈiːz dˈuː nˈɒt lˈiːn əɡˈɛnst ðə tɹˈAn dˈɔːz.', EN, .92), 'lean2': ('Please do not lean against the doors.', 'plˈiːz dˈuː nˈɒt lˈiːn əɡˈɛnst ðə dˈɔːz.', EN, .92), 'move': ('Please move to the centre of the car, and hold on to the handrail.', 'plˈiːz mˈuːv tə ðə sˈɛntəɹ əv ðə kˈɑː, and hˈQld ˈɒn tə ðə hˈandɹˌAl.', EN, .92),
  'gap-en': ('Please mind the platform gap.', 'plˈiːz mˈInd ðə plˈatfɔːm ɡˈap.', EN, .9), 'gap-zh': ('请注意月台空隙。', zh('qing3 zhu4yi4 yue4tai2 kong1xi4.'), ZH, .95), 'gap-ms': ('Sila berhati-hati di ruang platform.', 'sˈila bərhˈati hˈati di rˈuaŋ plˈatfɔm.', MS, .95), 'gap-ta': ('தயவு செய்து ரயிலுக்கும் நடைமேடைக்கும் இடையே கவனமாக இருக்கவும்.', 'tˈʌjəvu sˈeɪðu, rəjˈiːlukːum nˈʌɖːɛɪ mˈeːɖːɛɪkːum ˈiɖːɛɪjeː kˈʌvʌnʌmɑːɡʌ ˈirukːʌvʊm.', TA, .86),
  'gap2-en': ('Please mind the gap.', 'plˈiːz mˈInd ðə ɡˈap.', EN, .9), 'gap2-zh': ('请小心空隙。', zh('qing3 xiao3xin1 kong1xi4.'), ZH, .95), 'gap2-ms': ('Berhati-hati di ruang platform.', 'bərhˈati hˈati di rˈuaŋ plˈatfɔm.', MS, .95),
  'yellow-en': ('For your own safety, please stand behind the yellow line.', 'fɔː jɔːɹ ˈQn sˈAfti, plˈiːz stˈand bəhˈInd ðə jˈɛlQ lˈIn.', EN, .9), 'yellow-zh': ('为了您的安全，请站在黄线后面。', zh('wei4le5 nin2de5 an1quan2, qing3 zhan4zai4 huang2xian4 hou4mian4.'), ZH, .95), 'yellow-ms': ('Untuk keselamatan anda, sila berdiri di belakang garisan kuning.', 'ˈuntʊk kəsəlˈamatan ˈanda, sˈila bərdˈiri di bəlˈakaŋ ɡarˈisan kˈunɪŋ.', MS, .95), 'yellow-ta': ('பாதுகாப்பிற்காக கோட்டிற்குப் பின்னால் நிற்கவும்.', SAFE_TA+'kˈoːʈːɪrkʊ pˈɪnːɑːl nˈɪrkəvum.', TA, .88),
  'sec-en': ('If you see any suspicious person or article, please inform our staff, or call nine nine nine.', 'ɪf juː sˈiː ˌɛni səspˈɪʃəs pˈɜːsən ɔːɹ ˈɑːtɪkəl, plˈiːz ɪnfˈɔːm ˈWə stˈɑːf, ɔː kˈɔːl nˈIn nˈIn nˈIn.', EN, .9), 'sec-zh': ('如果您发现可疑的人或物品，请通知我们的职员，或拨打九九九。', zh('ru2guo3 nin2 fa1xian4 ke3yi2de5 ren2 huo4 wu4pin3, qing3 tong1zhi1 wo3men5de5 zhi2yuan2, huo4 bo1da3 jiu3 jiu3 jiu3.'), ZH, .97), 'sec-ms': ('Jika anda ternampak orang atau barang yang mencurigakan, sila beritahu kakitangan kami, atau hubungi sembilan sembilan sembilan.', 'ʤˈika ˈanda tərnˈampak ˈoraŋ ˈatau bˈaraŋ jaŋ mənʧuriɡˈakan, sˈila bərɪtˈahu kakitˈaŋan kˈami, ˈatau hubˈuŋi səmbˈilan səmbˈilan səmbˈilan.', MS, .97), 'sec-ta': ('சந்தேகத்திற்குரிய எதையாவது பார்த்தால், நிலைய அதிகாரியிடம் தெரிவிக்கவும், அல்லது ஒன்பது ஒன்பது ஒன்பதுக்கு போன் செய்யவும்.', 'sʌndˈeːɡətːɪrkˌurijə ˈeðɛɪjɑːvəðu pˈɑːrtːɑːl, nˈilɛɪjə ˈʌðiɡɑːrijɪɖəm tˈerivikːəvum, ˈʌlːʌðu ˈonbəðu ˈonbəðu ˈonbəðukːu fˈoːn sˈejjəvum.', TA, .92),
  'hold-en': ('For your safety, please hold on to the handrail.', 'fɔː jɔː sˈAfti, plˈiːz hˈQld ˈɒn tə ðə hˈandɹˌAl.', EN, .9), 'hold-zh': ('为了您的安全，请紧握扶手。', zh('wei4le5 nin2de5 an1quan2, qing3 jin3wo4 fu2shou3.'), ZH, .95), 'hold-ms': ('Untuk keselamatan anda, sila pegang susur tangan.', 'ˈuntʊk kəsəlˈamatan ˈanda, sˈila pəɡˈaŋ sˈusur tˈaŋan.', MS, .95), 'hold-ta': ('பாதுகாப்பிற்காக கைப்பிடியைப் பிடிக்கவும்.', SAFE_TA+'kˈʌɪpːiɖijɛɪ pɪɖˈikːəvum.', TA, .9),
  'seat': ('Please give up your seat to someone who needs it more.', 'plˈiːz ɡˈɪv ˈʌp jɔː sˈiːt tə sˈʌmwʌn huː nˈiːdz ɪt mˈɔː.', EN, .95), 'food': ('Eating and drinking are not allowed in stations and trains. Thank you for your co-operation.', 'ˈiːtɪŋ and dɹˈɪŋkɪŋ ɑː nˈɒt əlˈWd ɪn stˈAʃənz and tɹˈAnz. θˈaŋk juː fɔː jɔː kQˌɒpəɹˈAʃən.', EN, .95), 'centre': ('For the comfort of other passengers, please move to the centre of the car.', 'fɔː ðə kˈʌmfət əv ˈʌðə pˈasɪnʤəz, plˈiːz mˈuːv tə ðə sˈɛntəɹ əv ðə kˈɑː.', EN, .95), 'letoff': ('Please give way to alighting passengers before boarding. Thank you.', 'plˈiːz ɡˈɪv wˈA tʊ əlˈItɪŋ pˈasɪnʤəz bəfˈɔː bˈɔːdɪŋ. θˈaŋk juː.', EN, .95),
  'will-end': ('This train service will end at', 'ðɪs tɹˈAn sˈɜːvɪs wɪl ˈɛnd at.', EN, .92), 'end': ('This train service ends here.', 'ðɪs tɹˈAn sˈɜːvɪs ˈɛndz hˈɪə.', EN, .9),
  'to-clockwise': ('The clockwise train is arriving.', 'ðə klˈɒkwIz tɹˈAn ɪz əɹˈIvɪŋ.', EN, .95), 'to-anticlockwise': ('The anticlockwise train is arriving.', 'ði ˌantiklˈɒkwIz tɹˈAn ɪz əɹˈIvɪŋ.', EN, .95), 'to-any': ('The train is arriving.', 'ðə tɹˈAn ɪz əɹˈIvɪŋ.', EN, .95),
  **{a+'-changi': (f'Change at {b} station for Expo and Changi Airport.', c+f'{SAY["expo"]} and {SAY["changi-airport"]}.', EN, .84) for a, b, c in (('ch', 'this', CH), ('cn', 'the next', CN))}, **{a+'-dhoby': (f'Change at {b} station for the Downtown Line, and for trains to Dhoby Ghaut.', c+LINE['DT']+f', and fɔː tɹˈAnz tə {SAY["dhoby-ghaut"]}.', EN, .84) for a, b, c in (('ch', 'this', CH), ('cn', 'the next', CN))}}

def clips():
  N = json.load(open(ROOT+'/data/network.json')); S = N['stations']; C = {}
  for k, s in S.items(): C['st-'+k] = (f"Next station, {s['name']}.", SAY[k]+'.', EN, SPEED.get(k, 1))
  O = list(LINE); every = {l for s in S.values() for l in s['lines']}; sets = set()
  for L, l in N['lines'].items():
    for p in l['paths']:
      for k in p['stations']:
        o = [x for x in O if x in S[k]['lines'] and (x != L or (p['id'] == 'CG' and k == 'tanah-merah') or (p['id'] == 'CE' and k == 'promenade'))]
        if o and not (p['id'] == 'EW' and k == 'tanah-merah'): sets.add('-'.join(o))
      if not p.get('loop') and p['stations'][0] != p['stations'][-1]:
        for k in (p['stations'][0], p['stations'][-1]): C['to-'+k] = (f"The train to {S[k]['name']} is arriving.", f"ðə tɹˈAn tə {SAY[k]} ɪz əɹˈIvɪŋ.", EN, .95)
  for q in sorted(sets):
    o = q.split('-'); j = lambda A, a: A[0] if len(A) == 1 else ', '.join(A[:-1])+a+A[-1]
    for a, b, c in (('ch-', 'this', CH), ('cn-', 'the next', CN)): C[a+q] = (f'Change at {b} station for the '+j([NAME[x] for x in o], ' or the ')+'.', c+j([LINE[x] for x in o], ' ɔː ')+'.', EN, .84)
  for k in {k for p in N['lines']['NE']['paths'] for k in p['stations']}: C['ar-'+k] = (f"{S[k]['name']} station.", SAY[k]+' stˈAʃən.', EN, .9)
  C.update(FIX); return C

if __name__ == '__main__':
  import numpy as np, soundfile as sf, kokoro_onnx
  K = kokoro_onnx.Kokoro(CACHE+'models/kokoro-v1.0.onnx', CACHE+'voices/voices-v1.0.bin'); SR = 24000; C = clips(); only = sys.argv[1:]; mp = OUT+'/clips.json'; os.makedirs(OUT, exist_ok=True)
  meta = json.load(open(mp)) if os.path.exists(mp) else {}; meta = {k: v for k, v in meta.items() if k in C}; vocab = K.tokenizer.vocab
  for f in os.listdir(OUT):
    if f.endswith('.mp3') and f[:-4] not in C: os.remove(OUT+'/'+f)
  style = lambda v: sum(K.get_voice_style(n)*w for n, w in LADY.items()).astype('float32') if v == 'lady' else v
  def say(p, voice, speed): # one sentence, with the silence at both ends cut off
    x, _ = K.create(p, style(voice), speed=speed, is_phonemes=True, trim=False); x = np.asarray(x, dtype=np.float64).ravel(); e = np.abs(x); on = np.where(np.convolve(e, np.ones(240)/240, 'same') > max(.004, e.max()*.012))[0]
    x = x[max(0, on[0]-900):on[-1]+2000]; n = min(len(x)//4, 480); x[:n//4] *= np.linspace(0, 1, n//4); x[-n:] *= np.linspace(1, 0, n); return x
  def named(ph, speed): # "Next station" and the name are said in one breath, cut apart at the quietest point between them, and joined with a pause as real systems do. The name can then be played alone.
    x, _ = K.create('nˈɛkst stˈAʃən. '+ph, style(EN), speed=speed, is_phonemes=True, trim=False); x = np.asarray(x, dtype=np.float64).ravel(); q = .9/speed; r = np.sqrt(np.convolve(x*x, np.ones(360)/360, 'same')); a, b = int(1.14*q*SR), int((1.29 if ph.startswith(SAY['macpherson']) else 1.42)*q*SR); m = a+int(r[a:b].argmin())
    on = np.where(r > r.max()*.012)[0]; u = x[max(0, on[0]-600):m].copy(); v = x[m:on[-1]+2000].copy(); u[-240:] *= np.linspace(1, 0, 240); v[:120] *= np.linspace(0, 1, 120); v[-480:] *= np.linspace(1, 0, 480); return np.concatenate([u, np.zeros(int(.36*SR)), v]), round(len(u)/SR+.34, 3)
  for k, (text, ph, voice, speed) in C.items():
    if only and not any(o in k for o in only): continue
    if not only and k[-3:] in ('-zh', '-ms', '-ta') and os.path.exists(f'{OUT}/{k}.mp3'): continue # made by tools/voices_gemini.py
    bad = {c for c in ph if c not in vocab and c != ' '}
    if bad: raise SystemExit(f'{k}: no such sounds: {bad}')
    A = []
    for i, p in enumerate(ph.split('. ') if not k.startswith('st-') else []):
      if i: A.append(np.zeros(int(.38*SR)))
      A.append(say(p if p.endswith('.') else p+'.', voice, speed))
    x = np.concatenate(A or [np.zeros(1)]); at = None; w = 480
    if k.startswith('st-'): x, at = named(ph, speed)
    r = np.sqrt(np.convolve(x*x, np.ones(w)/w, 'same'))
    act = r > r.max()*.1; x *= 10**(-19/20)/np.sqrt((x[act]**2).mean()); pk = .92; big = np.abs(x) > pk*.7 # -19 dB while speaking, peaks bent under -0.7 dB
    x[big] = np.sign(x[big])*(pk*.7+pk*.3*np.tanh((np.abs(x[big])-pk*.7)/(pk*.3)))
    t = tempfile.mktemp('.wav'); sf.write(t, x, SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '40k', '-map_metadata', '-1', '-write_xing', '0', '-id3v2_version', '0', f'{OUT}/{k}.mp3'], check=True); os.remove(t)
    meta[k] = [round(len(x)/SR, 2)]+([at] if at else [])
  json.dump(dict(sorted(meta.items())), open(mp, 'w'), separators=(',', ':')); print(len(meta), 'clips', round(sum(v[0] for v in meta.values())), 's', round(sum(os.path.getsize(OUT+'/'+f) for f in os.listdir(OUT))/1e6, 2), 'MB')

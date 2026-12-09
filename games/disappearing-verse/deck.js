/*
 * Disappearing Verse - the deck.
 *
 * GENERATED. Do not edit by hand: run
 *
 *     node tools/make-disappearing-verse.js
 *
 * after changing tools/disappearing-verse-verses.json (which verses) or
 * re-running `node tools/fetch-verses.js disappearing-verse` (the text). Every
 * quote below was fetched from the KJV and from Ang Dating Biblia (1905), both
 * public domain, and none was typed. A test compares each one against
 * tools/disappearing-verse-source.json.
 *
 * THE GAME. The whole room reads a memory verse aloud together. Each click
 * hides more of its words - a quarter, a half, three quarters, all of them -
 * and the room says it again each time, filling the gaps from memory. Then the
 * whole verse comes back. Six screens. Which words hide is fixed by the
 * puzzle's id, so going back shows the same blanks, and each screen hides
 * everything the one before it did.
 *
 * DIFFICULTY is the number of words in the English passage (15 or fewer 1, 30
 * or fewer 2, more 3); the Tagalog variant of a passage carries the same.
 */
window.DECK = {
  id: 'disappearing-verse',
  title: 'Disappearing Verse',
  idPrefix: 'dv',   // shown on the projector, and it seeds which words hide
  shuffle: true,
  sessionSize: 5,
  languages: ['en', 'fil'],
  // A verse is learned by saying it again, so nothing is used up: every
  // night can play any verse. Nothing is remembered between rounds.
  remembers: false,
  // The whole room says it together. Nobody wins a memory verse.
  teams: false,
  howToPlay: [
    'A memory verse on the screen. Everyone reads it out loud together.',
    'Each click hides more of its words. Say it again, filling the gaps.',
    'When every word is gone, say it by heart. Then the whole verse comes back.',
  ],
  versions: {
    en: 'King James Version',
    fil: 'Ang Dating Biblia (1905)',
  },
  credits: {
    en: 'Scripture taken from the King James Version \u2014 public domain.',
    fil: 'Ang Dating Biblia (1905) \u2014 public domain.',
  },
  puzzles: [
    {
      id: 'dv-01', answer: 'John 3:16', difficulty: 2,
      variants: [
        { type: 'fade', difficulty: 2,
          quote: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.',
          verse: 'John 3:16' },
        { type: 'fade', lang: 'fil', answer: 'Juan 3:16', difficulty: 2,
          quote: 'Sapagka\'t gayon na lamang ang pagsinta ng Dios sa sanglibutan, na ibinigay niya ang kaniyang bugtong na Anak, upang ang sinomang sa kaniya\'y sumampalataya ay huwag mapahamak, kundi magkaroon ng buhay na walang hanggan.',
          verse: 'Juan 3:16' },
      ],
    },
    {
      id: 'dv-02', answer: 'Exodus 20:8', difficulty: 1,
      variants: [
        { type: 'fade', difficulty: 1,
          quote: 'Remember the sabbath day, to keep it holy.',
          verse: 'Exodus 20:8' },
        { type: 'fade', lang: 'fil', answer: 'Exodo 20:8', difficulty: 1,
          quote: 'Alalahanin mo ang araw ng sabbath upang ipangilin.',
          verse: 'Exodo 20:8' },
      ],
    },
    {
      id: 'dv-03', answer: 'Exodus 20:11', difficulty: 3,
      variants: [
        { type: 'fade', difficulty: 3,
          quote: 'For in six days the Lord made heaven and earth, the sea, and all that in them is, and rested the seventh day: wherefore the Lord blessed the sabbath day, and hallowed it.',
          verse: 'Exodus 20:11' },
        { type: 'fade', lang: 'fil', answer: 'Exodo 20:11', difficulty: 3,
          quote: 'Sapagka\'t sa anim na araw ay ginawa ng Panginoon ang langit at lupa, ang dagat, at lahat ng nangaroon, at nagpahinga sa ikapitong araw; na ano pa\'t pinagpala ng Panginoon ang araw ng sabbath, at pinakabanal.',
          verse: 'Exodo 20:11' },
      ],
    },
    {
      id: 'dv-04', answer: 'Revelation 14:12', difficulty: 2,
      variants: [
        { type: 'fade', difficulty: 2,
          quote: 'Here is the patience of the saints: here are they that keep the commandments of God, and the faith of Jesus.',
          verse: 'Revelation 14:12' },
        { type: 'fade', lang: 'fil', answer: 'Pahayag 14:12', difficulty: 2,
          quote: 'Narito ang pagtitiyaga ng mga banal, ng mga nagsisitupad ng mga utos ng Dios, at ng pananampalataya kay Jesus.',
          verse: 'Pahayag 14:12' },
      ],
    },
    {
      id: 'dv-05', answer: 'John 14:1', difficulty: 1,
      variants: [
        { type: 'fade', difficulty: 1,
          quote: 'Let not your heart be troubled: ye believe in God, believe also in me.',
          verse: 'John 14:1' },
        { type: 'fade', lang: 'fil', answer: 'Juan 14:1', difficulty: 1,
          quote: 'Huwag magulumihanan ang inyong puso: magsisampalataya kayo sa Dios, magsisampalataya naman kayo sa akin.',
          verse: 'Juan 14:1' },
      ],
    },
    {
      id: 'dv-06', answer: 'John 14:2-3', difficulty: 3,
      variants: [
        { type: 'fade', difficulty: 3,
          quote: 'In my Father’s house are many mansions: if it were not so, I would have told you. I go to prepare a place for you. And if I go and prepare a place for you, I will come again, and receive you unto myself; that where I am, there ye may be also.',
          verse: 'John 14:2-3' },
        { type: 'fade', lang: 'fil', answer: 'Juan 14:2-3', difficulty: 3,
          quote: 'Sa bahay ng aking Ama ay maraming tahanan; kung di gayon, ay sinabi ko sana sa inyo; sapagka\'t ako\'y paroroon upang ipaghanda ko kayo ng dakong kalalagyan. At kung ako\'y pumaroon at kayo\'y maipaghanda ng kalalagyan, ay muling paririto ako, at kayo\'y tatanggapin ko sa aking sarili; upang kung saan ako naroroon, kayo naman ay dumoon.',
          verse: 'Juan 14:2-3' },
      ],
    },
    {
      id: 'dv-07', answer: '3 John 1:2', difficulty: 2,
      variants: [
        { type: 'fade', difficulty: 2,
          quote: 'Beloved, I wish above all things that thou mayest prosper and be in health, even as thy soul prospereth.',
          verse: '3 John 1:2' },
        { type: 'fade', lang: 'fil', answer: '3 Juan 1:2', difficulty: 2,
          quote: 'Minamahal, aking idinadalangin na sa lahat ng mga bagay ay guminhawa ka at bumuti ang iyong katawan, na gaya ng pagginhawa ng iyong kaluluwa.',
          verse: '3 Juan 1:2' },
      ],
    },
    {
      id: 'dv-08', answer: 'Psalm 119:105', difficulty: 1,
      variants: [
        { type: 'fade', difficulty: 1,
          quote: 'Thy word is a lamp unto my feet, and a light unto my path.',
          verse: 'Psalm 119:105' },
        { type: 'fade', lang: 'fil', answer: 'Mga Awit 119:105', difficulty: 1,
          quote: 'Ang salita mo\'y ilawan sa aking mga paa, at liwanag sa aking landas.',
          verse: 'Mga Awit 119:105' },
      ],
    },
    {
      id: 'dv-09', answer: 'Psalm 119:11', difficulty: 1,
      variants: [
        { type: 'fade', difficulty: 1,
          quote: 'Thy word have I hid in mine heart, that I might not sin against thee.',
          verse: 'Psalm 119:11' },
        { type: 'fade', lang: 'fil', answer: 'Mga Awit 119:11', difficulty: 1,
          quote: 'Ang salita mo\'y aking iningatan sa aking puso: upang huwag akong magkasala laban sa iyo.',
          verse: 'Mga Awit 119:11' },
      ],
    },
    {
      id: 'dv-10', answer: 'Proverbs 3:5-6', difficulty: 2,
      variants: [
        { type: 'fade', difficulty: 2,
          quote: 'Trust in the Lord with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths.',
          verse: 'Proverbs 3:5-6' },
        { type: 'fade', lang: 'fil', answer: 'Mga Kawikaan 3:5-6', difficulty: 2,
          quote: 'Tumiwala ka sa Panginoon ng buong puso mo, at huwag kang manalig sa iyong sariling kaunawaan: Kilalanin mo siya sa lahat ng iyong mga lakad, at kaniyang ituturo ang iyong mga landas.',
          verse: 'Mga Kawikaan 3:5-6' },
      ],
    },
    {
      id: 'dv-11', answer: 'Jeremiah 29:11', difficulty: 2,
      variants: [
        { type: 'fade', difficulty: 2,
          quote: 'For I know the thoughts that I think toward you, saith the Lord, thoughts of peace, and not of evil, to give you an expected end.',
          verse: 'Jeremiah 29:11' },
        { type: 'fade', lang: 'fil', answer: 'Jeremias 29:11', difficulty: 2,
          quote: 'Sapagka\'t nalalaman ko ang mga pagiisip na aking iniisip sa inyo, sabi ng Panginoon, mga pagiisip tungkol sa kapayapaan, at hindi tungkol sa kasamaan, upang bigyan kayo ng pagasa sa inyong huling wakas.',
          verse: 'Jeremias 29:11' },
      ],
    },
    {
      id: 'dv-12', answer: 'Isaiah 40:31', difficulty: 3,
      variants: [
        { type: 'fade', difficulty: 3,
          quote: 'But they that wait upon the Lord shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.',
          verse: 'Isaiah 40:31' },
        { type: 'fade', lang: 'fil', answer: 'Isaias 40:31', difficulty: 3,
          quote: 'Nguni\'t silang nangaghihintay sa Panginoon ay mangagbabagong lakas; sila\'y paiilanglang na may mga pakpak na parang mga aguila; sila\'y magsisitakbo, at hindi mangapapagod; sila\'y magsisilakad, at hindi manganghihina.',
          verse: 'Isaias 40:31' },
      ],
    },
    {
      id: 'dv-13', answer: 'Romans 6:23', difficulty: 2,
      variants: [
        { type: 'fade', difficulty: 2,
          quote: 'For the wages of sin is death; but the gift of God is eternal life through Jesus Christ our Lord.',
          verse: 'Romans 6:23' },
        { type: 'fade', lang: 'fil', answer: 'Mga Romano 6:23', difficulty: 2,
          quote: 'Sapagka\'t ang kabayaran ng kasalanan ay kamatayan; datapuwa\'t ang kaloob na walang bayad ng Dios ay buhay na walang hanggan kay Cristo Jesus na Panginoon natin.',
          verse: 'Mga Romano 6:23' },
      ],
    },
    {
      id: 'dv-14', answer: 'Romans 8:28', difficulty: 2,
      variants: [
        { type: 'fade', difficulty: 2,
          quote: 'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.',
          verse: 'Romans 8:28' },
        { type: 'fade', lang: 'fil', answer: 'Mga Romano 8:28', difficulty: 2,
          quote: 'At nalalaman natin na ang lahat ng mga bagay ay nagkakalakip na gumagawa sa ikabubuti ng mga nagsisiibig sa Dios, sa makatuwid baga\'y niyaong mga tinawag alinsunod sa kaniyang nasa.',
          verse: 'Mga Romano 8:28' },
      ],
    },
    {
      id: 'dv-15', answer: 'Matthew 6:33', difficulty: 2,
      variants: [
        { type: 'fade', difficulty: 2,
          quote: 'But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you.',
          verse: 'Matthew 6:33' },
        { type: 'fade', lang: 'fil', answer: 'Mateo 6:33', difficulty: 2,
          quote: 'Datapuwa\'t hanapin muna ninyo ang kaniyang kaharian, at ang kaniyang katuwiran; at ang lahat ng mga bagay na ito ay pawang idaragdag sa inyo.',
          verse: 'Mateo 6:33' },
      ],
    },
    {
      id: 'dv-16', answer: '1 John 1:9', difficulty: 2,
      variants: [
        { type: 'fade', difficulty: 2,
          quote: 'If we confess our sins, he is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.',
          verse: '1 John 1:9' },
        { type: 'fade', lang: 'fil', answer: '1 Juan 1:9', difficulty: 2,
          quote: 'Kung ipinahahayag natin ang ating mga kasalanan, ay tapat at banal siya na tayo\'y patatawarin sa ating mga kasalanan, at tayo\'y lilinisin sa lahat ng kalikuan.',
          verse: '1 Juan 1:9' },
      ],
    },
    {
      id: 'dv-17', answer: 'Joshua 1:9', difficulty: 2,
      variants: [
        { type: 'fade', difficulty: 2,
          quote: 'Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the Lord thy God is with thee whithersoever thou goest.',
          verse: 'Joshua 1:9' },
        { type: 'fade', lang: 'fil', answer: 'Josue 1:9', difficulty: 2,
          quote: 'Hindi ba kita inutusan? Ikaw ay magpakalakas at magpakatapang na mabuti; huwag kang matakot, ni manglupaypay: sapagka\'t ang Panginoon mong Dios ay sumasa iyo saan ka man pumaroon.',
          verse: 'Josue 1:9' },
      ],
    },
    {
      id: 'dv-18', answer: 'Psalm 46:1', difficulty: 1,
      variants: [
        { type: 'fade', difficulty: 1,
          quote: 'God is our refuge and strength, a very present help in trouble.',
          verse: 'Psalm 46:1' },
        { type: 'fade', lang: 'fil', answer: 'Mga Awit 46:1', difficulty: 1,
          quote: 'Ang Dios ay ating ampunan at kalakasan, handang saklolo sa kabagabagan.',
          verse: 'Mga Awit 46:1' },
      ],
    },
    {
      id: 'dv-19', answer: 'Ecclesiastes 12:13', difficulty: 2,
      variants: [
        { type: 'fade', difficulty: 2,
          quote: 'Let us hear the conclusion of the whole matter: Fear God, and keep his commandments: for this is the whole duty of man.',
          verse: 'Ecclesiastes 12:13' },
        { type: 'fade', lang: 'fil', answer: 'Mangangaral 12:13', difficulty: 2,
          quote: 'Ito ang wakas ng bagay; lahat ay narinig: ikaw ay matakot sa Dios, at sundin mo ang kaniyang mga utos; sapagka\'t ito ang buong katungkulan ng tao.',
          verse: 'Mangangaral 12:13' },
      ],
    },
    {
      id: 'dv-20', answer: 'Revelation 14:7', difficulty: 3,
      variants: [
        { type: 'fade', difficulty: 3,
          quote: 'Saying with a loud voice, Fear God, and give glory to him; for the hour of his judgment is come: and worship him that made heaven, and earth, and the sea, and the fountains of waters.',
          verse: 'Revelation 14:7' },
        { type: 'fade', lang: 'fil', answer: 'Pahayag 14:7', difficulty: 3,
          quote: 'At sinasabi niya ng malakas na tinig, Matakot kayo sa Dios, at magbigay kaluwalhatian sa kaniya; sapagka\'t dumating ang panahon ng kaniyang paghatol: at magsisamba kayo sa gumawa ng langit at ng lupa at ng dagat at ng mga bukal ng tubig.',
          verse: 'Pahayag 14:7' },
      ],
    },
    {
      id: 'dv-21', answer: 'John 14:15', difficulty: 1,
      variants: [
        { type: 'fade', difficulty: 1,
          quote: 'If ye love me, keep my commandments.',
          verse: 'John 14:15' },
        { type: 'fade', lang: 'fil', answer: 'Juan 14:15', difficulty: 1,
          quote: 'Kung ako\'y inyong iniibig, ay tutuparin ninyo ang aking mga utos.',
          verse: 'Juan 14:15' },
      ],
    },
    {
      id: 'dv-22', answer: '2 Timothy 2:15', difficulty: 2,
      variants: [
        { type: 'fade', difficulty: 2,
          quote: 'Study to shew thyself approved unto God, a workman that needeth not to be ashamed, rightly dividing the word of truth.',
          verse: '2 Timothy 2:15' },
        { type: 'fade', lang: 'fil', answer: '2 Timoteo 2:15', difficulty: 2,
          quote: 'Pagsikapan mong humarap na subok sa Dios, manggagawang walang anomang ikahihiya, na gumagamit na matuwid ng salita ng katotohanan.',
          verse: '2 Timoteo 2:15' },
      ],
    },
    {
      id: 'dv-23', answer: '1 Corinthians 10:31', difficulty: 2,
      variants: [
        { type: 'fade', difficulty: 2,
          quote: 'Whether therefore ye eat, or drink, or whatsoever ye do, do all to the glory of God.',
          verse: '1 Corinthians 10:31' },
        { type: 'fade', lang: 'fil', answer: '1 Mga Corinto 10:31', difficulty: 2,
          quote: 'Kaya kung kayo\'y nagsisikain man, o nagsisiinom man o anoman ang inyong ginagawa, gawin ninyo ang lahat sa ikaluluwalhati ng Dios.',
          verse: '1 Mga Corinto 10:31' },
      ],
    },
    {
      id: 'dv-24', answer: 'Matthew 11:28', difficulty: 2,
      variants: [
        { type: 'fade', difficulty: 2,
          quote: 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.',
          verse: 'Matthew 11:28' },
        { type: 'fade', lang: 'fil', answer: 'Mateo 11:28', difficulty: 2,
          quote: 'Magsiparito sa akin, kayong lahat na nangapapagal at nangabibigatang lubha, at kayo\'y aking papagpapahingahin.',
          verse: 'Mateo 11:28' },
      ],
    },
    {
      id: 'dv-25', answer: 'Micah 6:8', difficulty: 3,
      variants: [
        { type: 'fade', difficulty: 3,
          quote: 'He hath shewed thee, O man, what is good; and what doth the Lord require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?',
          verse: 'Micah 6:8' },
        { type: 'fade', lang: 'fil', answer: 'Mikas 6:8', difficulty: 3,
          quote: 'Kaniyang ipinakilala sa iyo, Oh tao, kung ano ang mabuti; at ano ang hinihingi ng Panginoon sa iyo, kundi gumawa na may kaganapan, at ibigin ang kaawaan, at lumakad na may kababaan na kasama ng iyong Dios.',
          verse: 'Mikas 6:8' },
      ],
    },
    {
      id: 'dv-26', answer: 'Ephesians 2:8-9', difficulty: 2,
      variants: [
        { type: 'fade', difficulty: 2,
          quote: 'For by grace are ye saved through faith; and that not of yourselves: it is the gift of God: Not of works, lest any man should boast.',
          verse: 'Ephesians 2:8-9' },
        { type: 'fade', lang: 'fil', answer: 'Mga Efeso 2:8-9', difficulty: 2,
          quote: 'Sapagka\'t sa biyaya kayo\'y nangaligtas sa pamamagitan ng pananampalataya; at ito\'y hindi sa inyong sarili, ito\'y kaloob ng Dios; Hindi sa pamamagitan ng mga gawa, upang ang sinoman ay huwag magmapuri.',
          verse: 'Mga Efeso 2:8-9' },
      ],
    },
    {
      id: 'dv-27', answer: 'Psalm 51:10', difficulty: 1,
      variants: [
        { type: 'fade', difficulty: 1,
          quote: 'Create in me a clean heart, O God; and renew a right spirit within me.',
          verse: 'Psalm 51:10' },
        { type: 'fade', lang: 'fil', answer: 'Mga Awit 51:10', difficulty: 1,
          quote: 'Likhaan mo ako ng isang malinis na puso, Oh Dios; at magbago ka ng isang matuwid na espiritu sa loob ko.',
          verse: 'Mga Awit 51:10' },
      ],
    },
    {
      id: 'dv-28', answer: '1 Timothy 4:12', difficulty: 2,
      variants: [
        { type: 'fade', difficulty: 2,
          quote: 'Let no man despise thy youth; but be thou an example of the believers, in word, in conversation, in charity, in spirit, in faith, in purity.',
          verse: '1 Timothy 4:12' },
        { type: 'fade', lang: 'fil', answer: '1 Timoteo 4:12', difficulty: 2,
          quote: 'Huwag hamakin ng sinoman ang iyong kabataan; kundi ikaw ay maging uliran ng mga nagsisisampalataya, sa pananalita, sa pamumuhay, sa pagibig, sa pananampalataya, sa kalinisan.',
          verse: '1 Timoteo 4:12' },
      ],
    },
    {
      id: 'dv-29', answer: 'Ecclesiastes 12:1', difficulty: 3,
      variants: [
        { type: 'fade', difficulty: 3,
          quote: 'Remember now thy Creator in the days of thy youth, while the evil days come not, nor the years draw nigh, when thou shalt say, I have no pleasure in them;',
          verse: 'Ecclesiastes 12:1' },
        { type: 'fade', lang: 'fil', answer: 'Mangangaral 12:1', difficulty: 3,
          quote: 'Alalahanin mo rin naman ang Maylalang sa iyo sa mga kaarawan ng iyong kabataan, bago dumating ang mga masamang araw, at ang mga taon ay lumapit, pagka iyong sasabihin, Wala akong kaluguran sa mga yaon;',
          verse: 'Mangangaral 12:1' },
      ],
    },
    {
      id: 'dv-30', answer: 'Philippians 4:13', difficulty: 1,
      variants: [
        { type: 'fade', difficulty: 1,
          quote: 'I can do all things through Christ which strengtheneth me.',
          verse: 'Philippians 4:13' },
        { type: 'fade', lang: 'fil', answer: 'Mga Taga-Filipos 4:13', difficulty: 1,
          quote: 'Lahat ng mga bagay ay aking magagawa doon sa nagpapalakas sa akin.',
          verse: 'Mga Taga-Filipos 4:13' },
      ],
    },
    {
      id: 'dv-31', answer: 'Psalm 23:1', difficulty: 1,
      variants: [
        { type: 'fade', difficulty: 1,
          quote: 'The Lord is my shepherd; I shall not want.',
          verse: 'Psalm 23:1' },
        { type: 'fade', lang: 'fil', answer: 'Mga Awit 23:1', difficulty: 1,
          quote: 'Ang Panginoon ay aking pastor; hindi ako mangangailangan.',
          verse: 'Mga Awit 23:1' },
      ],
    },
  ],
};

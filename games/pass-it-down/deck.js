/*
 * Pass It Down - the deck.
 *
 * GENERATED. Do not edit by hand: run
 *
 *     node tools/make-pass-it-down.js
 *
 * after changing tools/pass-it-down-verses.json (which verses) or re-running
 * tools/fetch-pass-it-down.js (the text). Every quote below was fetched from
 * the KJV and from Ang Dating Biblia (1905), both public domain, and none was
 * typed. A test compares each one against tools/pass-it-down-source.json.
 *
 * THE GAME. The room makes two or three lines. Only the front person of each
 * line looks at the screen, which shows a verse for fifteen seconds and then
 * hides it BY ITSELF - the only screen in the suite that moves on at zero.
 * The verse is whispered down the line, the last person says it out loud, and
 * the screen shows what it really was. Five screens: how to line up, the
 * verse, whisper, say it, the reveal.
 *
 * DIFFICULTY follows the length of the English verse (under 60 characters 1,
 * under 120 2, longer 3), and the Tagalog variant of a verse carries the same.
 *
 * No music: the clock is silent but for one beep, so the front of each line
 * knows the time is up.
 */
window.DECK = {
  id: 'pass-it-down',
  title: 'Pass It Down',
  idPrefix: 'pd',   // shown on the projector, so it must never hint the answer
  shuffle: true,
  sessionSize: 6,
  languages: ['en', 'fil'],
  // A verse is not used up by being played: a youth night plays this one
  // with different lines every time. Nothing is remembered between rounds.
  remembers: false,
  howToPlay: [
    'Make two or three lines. Only the front of each line may look at the screen.',
    'A verse shows for 15 seconds, then hides itself. Whisper it down the line.',
    'The last person in each line says it out loud. Then see how close it was.',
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
      id: 'pd-01', answer: 'John 11:35', difficulty: 1,
      variants: [
        { type: 'whisper', difficulty: 1,
          quote: 'Jesus wept.',
          verse: 'John 11:35' },
        { type: 'whisper', lang: 'fil', answer: 'Juan 11:35', difficulty: 1,
          quote: 'Tumangis si Jesus.',
          verse: 'Juan 11:35' },
      ],
    },
    {
      id: 'pd-02', answer: 'Psalm 23:1', difficulty: 1,
      variants: [
        { type: 'whisper', difficulty: 1,
          quote: 'The Lord is my shepherd; I shall not want.',
          verse: 'Psalm 23:1' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Awit 23:1', difficulty: 1,
          quote: 'Ang Panginoon ay aking pastor; hindi ako mangangailangan.',
          verse: 'Mga Awit 23:1' },
      ],
    },
    {
      id: 'pd-03', answer: 'Philippians 4:13', difficulty: 1,
      variants: [
        { type: 'whisper', difficulty: 1,
          quote: 'I can do all things through Christ which strengtheneth me.',
          verse: 'Philippians 4:13' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Taga-Filipos 4:13', difficulty: 1,
          quote: 'Lahat ng mga bagay ay aking magagawa doon sa nagpapalakas sa akin.',
          verse: 'Mga Taga-Filipos 4:13' },
      ],
    },
    {
      id: 'pd-04', answer: 'Genesis 1:1', difficulty: 1,
      variants: [
        { type: 'whisper', difficulty: 1,
          quote: 'In the beginning God created the heaven and the earth.',
          verse: 'Genesis 1:1' },
        { type: 'whisper', lang: 'fil', answer: 'Genesis 1:1', difficulty: 1,
          quote: 'Nang pasimula ay nilikha ng Dios ang langit at ang lupa.',
          verse: 'Genesis 1:1' },
      ],
    },
    {
      id: 'pd-05', answer: '1 Thessalonians 5:16-17', difficulty: 1,
      variants: [
        { type: 'whisper', difficulty: 1,
          quote: 'Rejoice evermore. Pray without ceasing.',
          verse: '1 Thessalonians 5:16-17' },
        { type: 'whisper', lang: 'fil', answer: '1 Mga Taga-Tesalonica 5:16-17', difficulty: 1,
          quote: 'Mangagalak kayong lagi; Magsipanalangin kayong walang patid;',
          verse: '1 Mga Taga-Tesalonica 5:16-17' },
      ],
    },
    {
      id: 'pd-06', answer: 'Psalm 119:105', difficulty: 1,
      variants: [
        { type: 'whisper', difficulty: 1,
          quote: 'Thy word is a lamp unto my feet, and a light unto my path.',
          verse: 'Psalm 119:105' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Awit 119:105', difficulty: 1,
          quote: 'Ang salita mo\'y ilawan sa aking mga paa, at liwanag sa aking landas.',
          verse: 'Mga Awit 119:105' },
      ],
    },
    {
      id: 'pd-07', answer: 'Exodus 20:8', difficulty: 1,
      variants: [
        { type: 'whisper', difficulty: 1,
          quote: 'Remember the sabbath day, to keep it holy.',
          verse: 'Exodus 20:8' },
        { type: 'whisper', lang: 'fil', answer: 'Exodo 20:8', difficulty: 1,
          quote: 'Alalahanin mo ang araw ng sabbath upang ipangilin.',
          verse: 'Exodo 20:8' },
      ],
    },
    {
      id: 'pd-08', answer: '1 John 4:19', difficulty: 1,
      variants: [
        { type: 'whisper', difficulty: 1,
          quote: 'We love him, because he first loved us.',
          verse: '1 John 4:19' },
        { type: 'whisper', lang: 'fil', answer: '1 Juan 4:19', difficulty: 1,
          quote: 'Tayo\'y nagsisiibig, sapagka\'t siya\'y unang umibig sa atin.',
          verse: '1 Juan 4:19' },
      ],
    },
    {
      id: 'pd-09', answer: 'Psalm 56:3', difficulty: 1,
      variants: [
        { type: 'whisper', difficulty: 1,
          quote: 'What time I am afraid, I will trust in thee.',
          verse: 'Psalm 56:3' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Awit 56:3', difficulty: 1,
          quote: 'Sa panahong ako\'y matakot, aking ilalagak ang aking tiwala sa iyo.',
          verse: 'Mga Awit 56:3' },
      ],
    },
    {
      id: 'pd-10', answer: 'Luke 1:37', difficulty: 1,
      variants: [
        { type: 'whisper', difficulty: 1,
          quote: 'For with God nothing shall be impossible.',
          verse: 'Luke 1:37' },
        { type: 'whisper', lang: 'fil', answer: 'Lucas 1:37', difficulty: 1,
          quote: 'Sapagka\'t walang salitang mula sa Dios na di may kapangyarihan.',
          verse: 'Lucas 1:37' },
      ],
    },
    {
      id: 'pd-11', answer: 'Romans 3:23', difficulty: 1,
      variants: [
        { type: 'whisper', difficulty: 1,
          quote: 'For all have sinned, and come short of the glory of God;',
          verse: 'Romans 3:23' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Romano 3:23', difficulty: 1,
          quote: 'Sapagka\'t ang lahat ay nangagkasala nga, at hindi nangakaabot sa kaluwalhatian ng Dios;',
          verse: 'Mga Romano 3:23' },
      ],
    },
    {
      id: 'pd-12', answer: 'Psalm 100:1', difficulty: 1,
      variants: [
        { type: 'whisper', difficulty: 1,
          quote: 'Make a joyful noise unto the Lord, all ye lands.',
          verse: 'Psalm 100:1' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Awit 100:1', difficulty: 1,
          quote: 'Magkaingay kayo na may kagalakan sa Panginoon, kayong lahat na lupain.',
          verse: 'Mga Awit 100:1' },
      ],
    },
    {
      id: 'pd-13', answer: 'Hebrews 13:8', difficulty: 1,
      variants: [
        { type: 'whisper', difficulty: 1,
          quote: 'Jesus Christ the same yesterday, and to day, and for ever.',
          verse: 'Hebrews 13:8' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Hebreo 13:8', difficulty: 1,
          quote: 'Si Jesucristo ay siya ring kahapon at ngayon, oo at magpakailan man.',
          verse: 'Mga Hebreo 13:8' },
      ],
    },
    {
      id: 'pd-14', answer: '1 Peter 5:7', difficulty: 1,
      variants: [
        { type: 'whisper', difficulty: 1,
          quote: 'Casting all your care upon him; for he careth for you.',
          verse: '1 Peter 5:7' },
        { type: 'whisper', lang: 'fil', answer: '1 Pedro 5:7', difficulty: 1,
          quote: 'Na inyong ilagak sa kaniya ang lahat ng inyong kabalisahan, sapagka\'t kayo\'y ipinagmamalasakit niya.',
          verse: '1 Pedro 5:7' },
      ],
    },
    {
      id: 'pd-15', answer: '1 John 4:8', difficulty: 1,
      variants: [
        { type: 'whisper', difficulty: 1,
          quote: 'He that loveth not knoweth not God; for God is love.',
          verse: '1 John 4:8' },
        { type: 'whisper', lang: 'fil', answer: '1 Juan 4:8', difficulty: 1,
          quote: 'Ang hindi umiibig ay hindi nakakakilala sa Dios; sapagka\'t ang Dios ay pagibig.',
          verse: '1 Juan 4:8' },
      ],
    },
    {
      id: 'pd-16', answer: 'Psalm 118:24', difficulty: 2,
      variants: [
        { type: 'whisper', difficulty: 2,
          quote: 'This is the day which the Lord hath made; we will rejoice and be glad in it.',
          verse: 'Psalm 118:24' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Awit 118:24', difficulty: 2,
          quote: 'Ito ang araw na ginawa ng Panginoon; tayo\'y mangagagalak at ating katutuwaan.',
          verse: 'Mga Awit 118:24' },
      ],
    },
    {
      id: 'pd-17', answer: 'Proverbs 17:17', difficulty: 2,
      variants: [
        { type: 'whisper', difficulty: 2,
          quote: 'A friend loveth at all times, and a brother is born for adversity.',
          verse: 'Proverbs 17:17' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Kawikaan 17:17', difficulty: 2,
          quote: 'Ang kaibigan ay umiibig sa lahat ng panahon, at ang kapatid ay ipinanganak na ukol sa kasakunaan.',
          verse: 'Mga Kawikaan 17:17' },
      ],
    },
    {
      id: 'pd-18', answer: 'Romans 6:23', difficulty: 2,
      variants: [
        { type: 'whisper', difficulty: 2,
          quote: 'For the wages of sin is death; but the gift of God is eternal life through Jesus Christ our Lord.',
          verse: 'Romans 6:23' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Romano 6:23', difficulty: 2,
          quote: 'Sapagka\'t ang kabayaran ng kasalanan ay kamatayan; datapuwa\'t ang kaloob na walang bayad ng Dios ay buhay na walang hanggan kay Cristo Jesus na Panginoon natin.',
          verse: 'Mga Romano 6:23' },
      ],
    },
    {
      id: 'pd-19', answer: 'Ephesians 2:8', difficulty: 2,
      variants: [
        { type: 'whisper', difficulty: 2,
          quote: 'For by grace are ye saved through faith; and that not of yourselves: it is the gift of God:',
          verse: 'Ephesians 2:8' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Efeso 2:8', difficulty: 2,
          quote: 'Sapagka\'t sa biyaya kayo\'y nangaligtas sa pamamagitan ng pananampalataya; at ito\'y hindi sa inyong sarili, ito\'y kaloob ng Dios;',
          verse: 'Mga Efeso 2:8' },
      ],
    },
    {
      id: 'pd-20', answer: '2 Timothy 1:7', difficulty: 2,
      variants: [
        { type: 'whisper', difficulty: 2,
          quote: 'For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.',
          verse: '2 Timothy 1:7' },
        { type: 'whisper', lang: 'fil', answer: '2 Timoteo 1:7', difficulty: 2,
          quote: 'Sapagka\'t hindi tayo binigyan ng Dios ng espiritu ng katakutan; kundi ng kapangyarihan at ng pagibig at ng kahusayan.',
          verse: '2 Timoteo 1:7' },
      ],
    },
    {
      id: 'pd-21', answer: 'Hebrews 11:1', difficulty: 2,
      variants: [
        { type: 'whisper', difficulty: 2,
          quote: 'Now faith is the substance of things hoped for, the evidence of things not seen.',
          verse: 'Hebrews 11:1' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Hebreo 11:1', difficulty: 2,
          quote: 'Ngayon, ang pananampalataya ay siyang kapanatagan sa mga bagay na hinihintay, ang katunayan ng mga bagay na hindi nakikita.',
          verse: 'Mga Hebreo 11:1' },
      ],
    },
    {
      id: 'pd-22', answer: 'Matthew 11:28', difficulty: 2,
      variants: [
        { type: 'whisper', difficulty: 2,
          quote: 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.',
          verse: 'Matthew 11:28' },
        { type: 'whisper', lang: 'fil', answer: 'Mateo 11:28', difficulty: 2,
          quote: 'Magsiparito sa akin, kayong lahat na nangapapagal at nangabibigatang lubha, at kayo\'y aking papagpapahingahin.',
          verse: 'Mateo 11:28' },
      ],
    },
    {
      id: 'pd-23', answer: 'Revelation 14:12', difficulty: 2,
      variants: [
        { type: 'whisper', difficulty: 2,
          quote: 'Here is the patience of the saints: here are they that keep the commandments of God, and the faith of Jesus.',
          verse: 'Revelation 14:12' },
        { type: 'whisper', lang: 'fil', answer: 'Pahayag 14:12', difficulty: 2,
          quote: 'Narito ang pagtitiyaga ng mga banal, ng mga nagsisitupad ng mga utos ng Dios, at ng pananampalataya kay Jesus.',
          verse: 'Pahayag 14:12' },
      ],
    },
    {
      id: 'pd-24', answer: 'Matthew 6:33', difficulty: 2,
      variants: [
        { type: 'whisper', difficulty: 2,
          quote: 'But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you.',
          verse: 'Matthew 6:33' },
        { type: 'whisper', lang: 'fil', answer: 'Mateo 6:33', difficulty: 2,
          quote: 'Datapuwa\'t hanapin muna ninyo ang kaniyang kaharian, at ang kaniyang katuwiran; at ang lahat ng mga bagay na ito ay pawang idaragdag sa inyo.',
          verse: 'Mateo 6:33' },
      ],
    },
    {
      id: 'pd-25', answer: 'Psalm 46:1', difficulty: 2,
      variants: [
        { type: 'whisper', difficulty: 2,
          quote: 'God is our refuge and strength, a very present help in trouble.',
          verse: 'Psalm 46:1' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Awit 46:1', difficulty: 2,
          quote: 'Ang Dios ay ating ampunan at kalakasan, handang saklolo sa kabagabagan.',
          verse: 'Mga Awit 46:1' },
      ],
    },
    {
      id: 'pd-26', answer: 'Psalm 37:4', difficulty: 2,
      variants: [
        { type: 'whisper', difficulty: 2,
          quote: 'Delight thyself also in the Lord; and he shall give thee the desires of thine heart.',
          verse: 'Psalm 37:4' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Awit 37:4', difficulty: 2,
          quote: 'Magpakaligaya ka naman sa Panginoon; at bibigyan ka niya ng nasa ng iyong puso.',
          verse: 'Mga Awit 37:4' },
      ],
    },
    {
      id: 'pd-27', answer: 'John 15:13', difficulty: 2,
      variants: [
        { type: 'whisper', difficulty: 2,
          quote: 'Greater love hath no man than this, that a man lay down his life for his friends.',
          verse: 'John 15:13' },
        { type: 'whisper', lang: 'fil', answer: 'Juan 15:13', difficulty: 2,
          quote: 'Walang may lalong dakilang pagibig kay sa rito, na ibigay ng isang tao ang kaniyang buhay dahil sa kaniyang mga kaibigan.',
          verse: 'Juan 15:13' },
      ],
    },
    {
      id: 'pd-28', answer: 'Proverbs 22:6', difficulty: 2,
      variants: [
        { type: 'whisper', difficulty: 2,
          quote: 'Train up a child in the way he should go: and when he is old, he will not depart from it.',
          verse: 'Proverbs 22:6' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Kawikaan 22:6', difficulty: 2,
          quote: 'Turuan mo ang bata sa daan na dapat niyang lakaran, at pagka tumanda man siya ay hindi niya hihiwalayan.',
          verse: 'Mga Kawikaan 22:6' },
      ],
    },
    {
      id: 'pd-29', answer: 'Isaiah 26:3', difficulty: 2,
      variants: [
        { type: 'whisper', difficulty: 2,
          quote: 'Thou wilt keep him in perfect peace, whose mind is stayed on thee: because he trusteth in thee.',
          verse: 'Isaiah 26:3' },
        { type: 'whisper', lang: 'fil', answer: 'Isaias 26:3', difficulty: 2,
          quote: 'Iyong iingatan siya sa lubos na kapayapaan, na ang pagiisip ay sumasa iyo: sapagka\'t siya\'y tumitiwala sa iyo.',
          verse: 'Isaias 26:3' },
      ],
    },
    {
      id: 'pd-30', answer: '1 John 1:9', difficulty: 2,
      variants: [
        { type: 'whisper', difficulty: 2,
          quote: 'If we confess our sins, he is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.',
          verse: '1 John 1:9' },
        { type: 'whisper', lang: 'fil', answer: '1 Juan 1:9', difficulty: 2,
          quote: 'Kung ipinahahayag natin ang ating mga kasalanan, ay tapat at banal siya na tayo\'y patatawarin sa ating mga kasalanan, at tayo\'y lilinisin sa lahat ng kalikuan.',
          verse: '1 Juan 1:9' },
      ],
    },
    {
      id: 'pd-31', answer: 'Jeremiah 29:11', difficulty: 3,
      variants: [
        { type: 'whisper', difficulty: 3,
          quote: 'For I know the thoughts that I think toward you, saith the Lord, thoughts of peace, and not of evil, to give you an expected end.',
          verse: 'Jeremiah 29:11' },
        { type: 'whisper', lang: 'fil', answer: 'Jeremias 29:11', difficulty: 3,
          quote: 'Sapagka\'t nalalaman ko ang mga pagiisip na aking iniisip sa inyo, sabi ng Panginoon, mga pagiisip tungkol sa kapayapaan, at hindi tungkol sa kasamaan, upang bigyan kayo ng pagasa sa inyong huling wakas.',
          verse: 'Jeremias 29:11' },
      ],
    },
    {
      id: 'pd-32', answer: 'Romans 8:28', difficulty: 3,
      variants: [
        { type: 'whisper', difficulty: 3,
          quote: 'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.',
          verse: 'Romans 8:28' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Romano 8:28', difficulty: 3,
          quote: 'At nalalaman natin na ang lahat ng mga bagay ay nagkakalakip na gumagawa sa ikabubuti ng mga nagsisiibig sa Dios, sa makatuwid baga\'y niyaong mga tinawag alinsunod sa kaniyang nasa.',
          verse: 'Mga Romano 8:28' },
      ],
    },
    {
      id: 'pd-33', answer: 'John 3:16', difficulty: 3,
      variants: [
        { type: 'whisper', difficulty: 3,
          quote: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.',
          verse: 'John 3:16' },
        { type: 'whisper', lang: 'fil', answer: 'Juan 3:16', difficulty: 3,
          quote: 'Sapagka\'t gayon na lamang ang pagsinta ng Dios sa sanglibutan, na ibinigay niya ang kaniyang bugtong na Anak, upang ang sinomang sa kaniya\'y sumampalataya ay huwag mapahamak, kundi magkaroon ng buhay na walang hanggan.',
          verse: 'Juan 3:16' },
      ],
    },
    {
      id: 'pd-34', answer: 'Joshua 1:9', difficulty: 3,
      variants: [
        { type: 'whisper', difficulty: 3,
          quote: 'Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the Lord thy God is with thee whithersoever thou goest.',
          verse: 'Joshua 1:9' },
        { type: 'whisper', lang: 'fil', answer: 'Josue 1:9', difficulty: 3,
          quote: 'Hindi ba kita inutusan? Ikaw ay magpakalakas at magpakatapang na mabuti; huwag kang matakot, ni manglupaypay: sapagka\'t ang Panginoon mong Dios ay sumasa iyo saan ka man pumaroon.',
          verse: 'Josue 1:9' },
      ],
    },
    {
      id: 'pd-35', answer: 'Proverbs 3:5-6', difficulty: 3,
      variants: [
        { type: 'whisper', difficulty: 3,
          quote: 'Trust in the Lord with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths.',
          verse: 'Proverbs 3:5-6' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Kawikaan 3:5-6', difficulty: 3,
          quote: 'Tumiwala ka sa Panginoon ng buong puso mo, at huwag kang manalig sa iyong sariling kaunawaan: Kilalanin mo siya sa lahat ng iyong mga lakad, at kaniyang ituturo ang iyong mga landas.',
          verse: 'Mga Kawikaan 3:5-6' },
      ],
    },
    {
      id: 'pd-36', answer: 'Isaiah 40:31', difficulty: 3,
      variants: [
        { type: 'whisper', difficulty: 3,
          quote: 'But they that wait upon the Lord shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.',
          verse: 'Isaiah 40:31' },
        { type: 'whisper', lang: 'fil', answer: 'Isaias 40:31', difficulty: 3,
          quote: 'Nguni\'t silang nangaghihintay sa Panginoon ay mangagbabagong lakas; sila\'y paiilanglang na may mga pakpak na parang mga aguila; sila\'y magsisitakbo, at hindi mangapapagod; sila\'y magsisilakad, at hindi manganghihina.',
          verse: 'Isaias 40:31' },
      ],
    },
    {
      id: 'pd-37', answer: '1 Timothy 4:12', difficulty: 3,
      variants: [
        { type: 'whisper', difficulty: 3,
          quote: 'Let no man despise thy youth; but be thou an example of the believers, in word, in conversation, in charity, in spirit, in faith, in purity.',
          verse: '1 Timothy 4:12' },
        { type: 'whisper', lang: 'fil', answer: '1 Timoteo 4:12', difficulty: 3,
          quote: 'Huwag hamakin ng sinoman ang iyong kabataan; kundi ikaw ay maging uliran ng mga nagsisisampalataya, sa pananalita, sa pamumuhay, sa pagibig, sa pananampalataya, sa kalinisan.',
          verse: '1 Timoteo 4:12' },
      ],
    },
    {
      id: 'pd-38', answer: 'Psalm 139:14', difficulty: 3,
      variants: [
        { type: 'whisper', difficulty: 3,
          quote: 'I will praise thee; for I am fearfully and wonderfully made: marvellous are thy works; and that my soul knoweth right well.',
          verse: 'Psalm 139:14' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Awit 139:14', difficulty: 3,
          quote: 'Ako\'y magpapasalamat sa iyo; sapagka\'t nilalang ako na kakilakilabot at kagilagilalas: kagilagilalas ang iyong mga gawa; at nalalamang mabuti ng aking kaluluwa.',
          verse: 'Mga Awit 139:14' },
      ],
    },
    {
      id: 'pd-39', answer: 'Psalm 121:1-2', difficulty: 3,
      variants: [
        { type: 'whisper', difficulty: 3,
          quote: 'I will lift up mine eyes unto the hills, from whence cometh my help. My help cometh from the Lord, which made heaven and earth.',
          verse: 'Psalm 121:1-2' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Awit 121:1-2', difficulty: 3,
          quote: 'Ititingin ko ang aking mga mata sa mga bundok; saan baga manggagaling ang aking saklolo? Ang saklolo sa akin ay nanggagaling sa Panginoon, na gumawa ng langit at lupa.',
          verse: 'Mga Awit 121:1-2' },
      ],
    },
    {
      id: 'pd-40', answer: 'Revelation 3:20', difficulty: 3,
      variants: [
        { type: 'whisper', difficulty: 3,
          quote: 'Behold, I stand at the door, and knock: if any man hear my voice, and open the door, I will come in to him, and will sup with him, and he with me.',
          verse: 'Revelation 3:20' },
        { type: 'whisper', lang: 'fil', answer: 'Pahayag 3:20', difficulty: 3,
          quote: 'Narito ako\'y nakatayo sa pintuan at tumutuktok: kung ang sinoman ay duminig ng aking tinig at magbukas ng pinto, ako\'y papasok sa kaniya, at hahapong kasalo niya, at siya\'y kasalo ko.',
          verse: 'Pahayag 3:20' },
      ],
    },
    {
      id: 'pd-41', answer: 'Psalm 27:1', difficulty: 3,
      variants: [
        { type: 'whisper', difficulty: 3,
          quote: 'The Lord is my light and my salvation; whom shall I fear? the Lord is the strength of my life; of whom shall I be afraid?',
          verse: 'Psalm 27:1' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Awit 27:1', difficulty: 3,
          quote: 'Ang Panginoon ay aking liwanag, at aking kaligtasan: kanino ako matatakot? Ang Panginoon, ay katibayan ng aking buhay; kanino ako masisindak?',
          verse: 'Mga Awit 27:1' },
      ],
    },
    {
      id: 'pd-42', answer: 'Ecclesiastes 12:1', difficulty: 3,
      variants: [
        { type: 'whisper', difficulty: 3,
          quote: 'Remember now thy Creator in the days of thy youth, while the evil days come not, nor the years draw nigh, when thou shalt say, I have no pleasure in them;',
          verse: 'Ecclesiastes 12:1' },
        { type: 'whisper', lang: 'fil', answer: 'Mangangaral 12:1', difficulty: 3,
          quote: 'Alalahanin mo rin naman ang Maylalang sa iyo sa mga kaarawan ng iyong kabataan, bago dumating ang mga masamang araw, at ang mga taon ay lumapit, pagka iyong sasabihin, Wala akong kaluguran sa mga yaon;',
          verse: 'Mangangaral 12:1' },
      ],
    },
    {
      id: 'pd-43', answer: 'Isaiah 41:10', difficulty: 3,
      variants: [
        { type: 'whisper', difficulty: 3,
          quote: 'Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness.',
          verse: 'Isaiah 41:10' },
        { type: 'whisper', lang: 'fil', answer: 'Isaias 41:10', difficulty: 3,
          quote: 'Huwag kang matakot, sapagka\'t ako\'y sumasaiyo; huwag kang manglupaypay, sapagka\'t ako\'y iyong Dios; aking palalakasin ka; oo, aking tutulungan ka; oo, aking aalalayan ka ng kanang kamay ng aking katuwiran.',
          verse: 'Isaias 41:10' },
      ],
    },
    {
      id: 'pd-44', answer: 'Micah 6:8', difficulty: 3,
      variants: [
        { type: 'whisper', difficulty: 3,
          quote: 'He hath shewed thee, O man, what is good; and what doth the Lord require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?',
          verse: 'Micah 6:8' },
        { type: 'whisper', lang: 'fil', answer: 'Mikas 6:8', difficulty: 3,
          quote: 'Kaniyang ipinakilala sa iyo, Oh tao, kung ano ang mabuti; at ano ang hinihingi ng Panginoon sa iyo, kundi gumawa na may kaganapan, at ibigin ang kaawaan, at lumakad na may kababaan na kasama ng iyong Dios.',
          verse: 'Mikas 6:8' },
      ],
    },
    {
      id: 'pd-45', answer: 'Psalm 23:4', difficulty: 3,
      variants: [
        { type: 'whisper', difficulty: 3,
          quote: 'Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.',
          verse: 'Psalm 23:4' },
        { type: 'whisper', lang: 'fil', answer: 'Mga Awit 23:4', difficulty: 3,
          quote: 'Oo, bagaman ako\'y lumalakad sa libis ng lilim ng kamatayan, wala akong katatakutang kasamaan; sapagka\'t ikaw ay sumasa akin: ang iyong pamalo at ang iyong tungkod, ay nagsisialiw sa akin.',
          verse: 'Mga Awit 23:4' },
      ],
    },
  ],
};

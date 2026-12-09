/*
 * Sword Drill - the deck.
 *
 * GENERATED. Do not edit by hand: run
 *
 *     node tools/make-sword-drill.js
 *
 * after changing tools/sword-drill-verses.json or tools/sword-drill-books.json,
 * or re-running tools/fetch-verses.js. Every verse below was fetched from the
 * KJV and from Ang Dating Biblia (1905), both public domain, and every book's
 * place was read off the books list getBible gives for each; none was typed.
 * A test compares the deck against those files.
 *
 * THE GAME. The old Pathfinder drill. Everyone holds a closed Bible up high.
 * ATTENTION; then CHARGE!, with a reference big on the screen and thirty
 * seconds on the clock; the first to find it stands and reads it aloud; then
 * the verse, so the room can check the reader (their Bible may word it
 * differently). A book card asks for a book instead, and ends with where it
 * sits. With teams on, the driver presses the first finder's team.
 *
 * DIFFICULTY is how hard the BOOK is to find - Psalms 1, Habakkuk 3 - not how
 * famous the verse is. Verse cards are sd-001 on; book cards are sd-101 on.
 */
window.DECK = {
  id: 'sword-drill',
  title: 'Sword Drill',
  idPrefix: 'sd',   // shown on the projector, so it must never hint the answer
  shuffle: true,
  sessionSize: 10,
  languages: ['en', 'fil'],
  howToPlay: [
    'Everyone holds a closed Bible up high. No peeking, no thumbs in the pages.',
    'CHARGE! shows a verse or a book. The first to find it stands and reads it out.',
    'Then the screen shows the verse, so the room can check. With teams, press the reader\'s team.',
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
      id: 'sd-001', answer: 'Genesis 1:27', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'Genesis 1:27',
          quote: 'So God created man in his own image, in the image of God created he him; male and female created he them.' },
        { type: 'drill', lang: 'fil', answer: 'Genesis 1:27', difficulty: 1,
          verse: 'Genesis 1:27',
          quote: 'At nilalang ng Dios ang tao ayon sa kaniyang sariling larawan, ayon sa larawan ng Dios siya nilalang; nilalang niya sila na lalake at babae.' },
      ],
    },
    {
      id: 'sd-002', answer: 'Exodus 14:14', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'Exodus 14:14',
          quote: 'The Lord shall fight for you, and ye shall hold your peace.' },
        { type: 'drill', lang: 'fil', answer: 'Exodo 14:14', difficulty: 1,
          verse: 'Exodo 14:14',
          quote: 'Ipakikipaglaban kayo ng Panginoon, at kayo\'y tatahimik.' },
      ],
    },
    {
      id: 'sd-003', answer: 'Leviticus 19:18', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'Leviticus 19:18',
          quote: 'Thou shalt not avenge, nor bear any grudge against the children of thy people, but thou shalt love thy neighbour as thyself: I am the Lord.' },
        { type: 'drill', lang: 'fil', answer: 'Levitico 19:18', difficulty: 2,
          verse: 'Levitico 19:18',
          quote: 'Huwag kayong manghihiganti o magtatanim laban sa mga anak ng inyong bayan, kungdi iibigin ninyo ang inyong kapuwa na gaya ng sa inyong sarili: ako ang Panginoon.' },
      ],
    },
    {
      id: 'sd-004', answer: 'Numbers 23:19', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'Numbers 23:19',
          quote: 'God is not a man, that he should lie; neither the son of man, that he should repent: hath he said, and shall he not do it? or hath he spoken, and shall he not make it good?' },
        { type: 'drill', lang: 'fil', answer: 'Mga Bilang 23:19', difficulty: 2,
          verse: 'Mga Bilang 23:19',
          quote: 'Ang Dios ay hindi tao na magsisinungaling, Ni anak ng tao na magsisisi; Sinabi ba niya, at hindi niya gagawin? O sinalita ba niya, at hindi niya isasagawa?' },
      ],
    },
    {
      id: 'sd-005', answer: 'Deuteronomy 6:5', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'Deuteronomy 6:5',
          quote: 'And thou shalt love the Lord thy God with all thine heart, and with all thy soul, and with all thy might.' },
        { type: 'drill', lang: 'fil', answer: 'Deuteronomio 6:5', difficulty: 2,
          verse: 'Deuteronomio 6:5',
          quote: 'At iyong iibigin ang Panginoon mong Dios ng iyong buong puso, at ng iyong buong kaluluwa, at ng iyong buong lakas.' },
      ],
    },
    {
      id: 'sd-006', answer: 'Joshua 24:15', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'Joshua 24:15',
          quote: 'And if it seem evil unto you to serve the Lord, choose you this day whom ye will serve; whether the gods which your fathers served that were on the other side of the flood, or the gods of the Amorites, in whose land ye dwell: but as for me and my house, we will serve the Lord.' },
        { type: 'drill', lang: 'fil', answer: 'Josue 24:15', difficulty: 2,
          verse: 'Josue 24:15',
          quote: 'At kung inaakala ninyong masama na maglingkod sa Panginoon, ay piliin ninyo sa araw na ito kung sino ang inyong paglilingkuran; kung ang mga dios ng inyong mga magulang na pinaglingkuran sa dako roon ng Ilog, o ang dios ng mga Amorrheo na ang lupain nila ay inyong tinatahanan: nguni\'t sa ganang akin at ng aking sangbahayan ay maglilingkod kami sa Panginoon.' },
      ],
    },
    {
      id: 'sd-007', answer: 'Judges 6:12', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'Judges 6:12',
          quote: 'And the angel of the Lord appeared unto him, and said unto him, The Lord is with thee, thou mighty man of valour.' },
        { type: 'drill', lang: 'fil', answer: 'Mga Hukom 6:12', difficulty: 2,
          verse: 'Mga Hukom 6:12',
          quote: 'At napakita ang anghel ng Panginoon sa kaniya, at sinabi sa kaniya, Ang Panginoo\'y sumasaiyo, ikaw lalaking makapangyarihang may tapang.' },
      ],
    },
    {
      id: 'sd-008', answer: 'Ruth 2:12', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'Ruth 2:12',
          quote: 'The Lord recompense thy work, and a full reward be given thee of the Lord God of Israel, under whose wings thou art come to trust.' },
        { type: 'drill', lang: 'fil', answer: 'Ruth 2:12', difficulty: 2,
          verse: 'Ruth 2:12',
          quote: 'Gantihin nawa ng Panginoon ang iyong gawa, at bigyan ka nawa ng lubos na ganting pala ng Panginoon, ng Dios ng Israel, sa ilalim ng mga pakpak niyaong iyong kakanlungan.' },
      ],
    },
    {
      id: 'sd-009', answer: '1 Samuel 16:7', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: '1 Samuel 16:7',
          quote: 'But the Lord said unto Samuel, Look not on his countenance, or on the height of his stature; because I have refused him: for the Lord seeth not as man seeth; for man looketh on the outward appearance, but the Lord looketh on the heart.' },
        { type: 'drill', lang: 'fil', answer: '1 Samuel 16:7', difficulty: 2,
          verse: '1 Samuel 16:7',
          quote: 'Nguni\'t sinabi ng Panginoon kay Samuel, Huwag mong tingnan ang kaniyang mukha, o ang taas ng kaniyang kataasan; sapagka\'t aking itinakuwil siya: sapagka\'t hindi tumitingin ang Panginoon na gaya ng pagtingin ng tao: sapagka\'t ang tao ay tumitingin sa mukha, nguni\'t ang Panginoon ay tumitingin sa puso.' },
      ],
    },
    {
      id: 'sd-010', answer: '1 Kings 18:21', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: '1 Kings 18:21',
          quote: 'And Elijah came unto all the people, and said, How long halt ye between two opinions? if the Lord be God, follow him: but if Baal, then follow him. And the people answered him not a word.' },
        { type: 'drill', lang: 'fil', answer: '1 Mga Hari 18:21', difficulty: 2,
          verse: '1 Mga Hari 18:21',
          quote: 'At si Elias ay lumapit sa buong bayan, at nagsabi, Hanggang kaylan kayo mangagaalinlangan sa dalawang isipan? kung ang Panginoon ay Dios, sumunod kayo sa kaniya: nguni\'t kung si Baal, sumunod nga kayo sa kaniya. At ang bayan ay hindi sumagot sa kaniya kahit isang salita.' },
      ],
    },
    {
      id: 'sd-011', answer: '2 Kings 6:16', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: '2 Kings 6:16',
          quote: 'And he answered, Fear not: for they that be with us are more than they that be with them.' },
        { type: 'drill', lang: 'fil', answer: '2 Mga Hari 6:16', difficulty: 2,
          verse: '2 Mga Hari 6:16',
          quote: 'At siya\'y sumagot, Huwag kang matakot: sapagka\'t ang sumasaatin ay higit kay sa sumasa kanila.' },
      ],
    },
    {
      id: 'sd-012', answer: '1 Chronicles 16:34', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: '1 Chronicles 16:34',
          quote: 'O give thanks unto the Lord; for he is good; for his mercy endureth for ever.' },
        { type: 'drill', lang: 'fil', answer: '1 Mga Cronica 16:34', difficulty: 2,
          verse: '1 Mga Cronica 16:34',
          quote: 'Oh mangagpasalamat kayo sa Panginoon; sapagka\'t siya\'y mabuti: Sapagka\'t ang kaniyang kaawaan ay magpakailan man.' },
      ],
    },
    {
      id: 'sd-013', answer: '2 Chronicles 7:14', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: '2 Chronicles 7:14',
          quote: 'If my people, which are called by my name, shall humble themselves, and pray, and seek my face, and turn from their wicked ways; then will I hear from heaven, and will forgive their sin, and will heal their land.' },
        { type: 'drill', lang: 'fil', answer: '2 Mga Cronica 7:14', difficulty: 2,
          verse: '2 Mga Cronica 7:14',
          quote: 'Kung ang aking bayan na tinatawag sa pamamagitan ng aking pangalan ay magpakumbaba at dumalangin, at hanapin ang aking mukha, at talikuran ang kanilang masamang mga lakad; akin ngang didinggin sa langit, at ipatatawad ko ang kanilang kasalanan, at pagagalingin ko ang kanilang lupain.' },
      ],
    },
    {
      id: 'sd-014', answer: 'Esther 4:14', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'Esther 4:14',
          quote: 'For if thou altogether holdest thy peace at this time, then shall there enlargement and deliverance arise to the Jews from another place; but thou and thy father’s house shall be destroyed: and who knoweth whether thou art come to the kingdom for such a time as this?' },
        { type: 'drill', lang: 'fil', answer: 'Ester 4:14', difficulty: 2,
          verse: 'Ester 4:14',
          quote: 'Sapagka\'t kung ikaw ay lubos na tumahimik sa panahong ito, ay magtataglay nga ng katiwasayan at kaligtasan ang mga Judio sa ibang dako, nguni\'t ikaw at ang sangbahayan ng iyong magulang ay mapapahamak: at sinong nakakaalam na kung kaya ka pinasapit sa kaharian ay dahil sa bagay na ito?' },
      ],
    },
    {
      id: 'sd-015', answer: 'Job 1:21', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'Job 1:21',
          quote: 'And said, Naked came I out of my mother’s womb, and naked shall I return thither: the Lord gave, and the Lord hath taken away; blessed be the name of the Lord.' },
        { type: 'drill', lang: 'fil', answer: 'Job 1:21', difficulty: 2,
          verse: 'Job 1:21',
          quote: 'At sinabi niya, Hubad akong lumabas sa bahay-bata ng aking ina, at hubad na babalik ako roon: ang Panginoon ang nagbigay, at ang Panginoon ang nagalis; purihin ang pangalan ng Panginoon.' },
      ],
    },
    {
      id: 'sd-016', answer: 'Psalm 46:10', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'Psalm 46:10',
          quote: 'Be still, and know that I am God: I will be exalted among the heathen, I will be exalted in the earth.' },
        { type: 'drill', lang: 'fil', answer: 'Mga Awit 46:10', difficulty: 1,
          verse: 'Mga Awit 46:10',
          quote: 'Kayo ay magsitigil at kilalanin ninyo na ako ang Dios: ako\'y mabubunyi sa gitna ng mga bansa, ako\'y mabubunyi sa lupa.' },
      ],
    },
    {
      id: 'sd-017', answer: 'Psalm 139:14', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'Psalm 139:14',
          quote: 'I will praise thee; for I am fearfully and wonderfully made: marvellous are thy works; and that my soul knoweth right well.' },
        { type: 'drill', lang: 'fil', answer: 'Mga Awit 139:14', difficulty: 1,
          verse: 'Mga Awit 139:14',
          quote: 'Ako\'y magpapasalamat sa iyo; sapagka\'t nilalang ako na kakilakilabot at kagilagilalas: kagilagilalas ang iyong mga gawa; at nalalamang mabuti ng aking kaluluwa.' },
      ],
    },
    {
      id: 'sd-018', answer: 'Proverbs 22:6', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'Proverbs 22:6',
          quote: 'Train up a child in the way he should go: and when he is old, he will not depart from it.' },
        { type: 'drill', lang: 'fil', answer: 'Mga Kawikaan 22:6', difficulty: 1,
          verse: 'Mga Kawikaan 22:6',
          quote: 'Turuan mo ang bata sa daan na dapat niyang lakaran, at pagka tumanda man siya ay hindi niya hihiwalayan.' },
      ],
    },
    {
      id: 'sd-019', answer: 'Ecclesiastes 9:10', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'Ecclesiastes 9:10',
          quote: 'Whatsoever thy hand findeth to do, do it with thy might; for there is no work, nor device, nor knowledge, nor wisdom, in the grave, whither thou goest.' },
        { type: 'drill', lang: 'fil', answer: 'Mangangaral 9:10', difficulty: 2,
          verse: 'Mangangaral 9:10',
          quote: 'Anomang masumpungang gawain ng iyong kamay, gawin mo ng iyong kapangyarihan; sapagka\'t walang gawa, ni katha man, ni kaalaman man, ni karunungan man, sa Sheol, na iyong pinaparunan.' },
      ],
    },
    {
      id: 'sd-020', answer: 'Isaiah 41:10', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'Isaiah 41:10',
          quote: 'Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness.' },
        { type: 'drill', lang: 'fil', answer: 'Isaias 41:10', difficulty: 1,
          verse: 'Isaias 41:10',
          quote: 'Huwag kang matakot, sapagka\'t ako\'y sumasaiyo; huwag kang manglupaypay, sapagka\'t ako\'y iyong Dios; aking palalakasin ka; oo, aking tutulungan ka; oo, aking aalalayan ka ng kanang kamay ng aking katuwiran.' },
      ],
    },
    {
      id: 'sd-021', answer: 'Isaiah 53:5', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'Isaiah 53:5',
          quote: 'But he was wounded for our transgressions, he was bruised for our iniquities: the chastisement of our peace was upon him; and with his stripes we are healed.' },
        { type: 'drill', lang: 'fil', answer: 'Isaias 53:5', difficulty: 1,
          verse: 'Isaias 53:5',
          quote: 'Nguni\'t siya\'y nasugatan dahil sa ating mga pagsalangsang, siya\'y nabugbog dahil sa ating mga kasamaan, ang parusa ng tungkol sa ating kapayapaan ay nasa kaniya; at sa pamamagitan ng kaniyang mga latay ay nagsigaling tayo.' },
      ],
    },
    {
      id: 'sd-022', answer: 'Jeremiah 33:3', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'Jeremiah 33:3',
          quote: 'Call unto me, and I will answer thee, and shew thee great and mighty things, which thou knowest not.' },
        { type: 'drill', lang: 'fil', answer: 'Jeremias 33:3', difficulty: 2,
          verse: 'Jeremias 33:3',
          quote: 'Tumawag ka sa akin, at ako\'y sasagot sa iyo, at ako\'y magpapakita sa iyo ng mga dakilang bagay, at mahihirap na hindi mo nangalalaman.' },
      ],
    },
    {
      id: 'sd-023', answer: 'Lamentations 3:22', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: 'Lamentations 3:22',
          quote: 'It is of the Lord’s mercies that we are not consumed, because his compassions fail not.' },
        { type: 'drill', lang: 'fil', answer: 'Mga Panaghoy 3:22', difficulty: 3,
          verse: 'Mga Panaghoy 3:22',
          quote: 'Sa mga kaawaan nga ng Panginoon ay hindi tayo nalipol, sapagka\'t ang kaniyang mga habag ay hindi nauubos.' },
      ],
    },
    {
      id: 'sd-024', answer: 'Ezekiel 36:26', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'Ezekiel 36:26',
          quote: 'A new heart also will I give you, and a new spirit will I put within you: and I will take away the stony heart out of your flesh, and I will give you an heart of flesh.' },
        { type: 'drill', lang: 'fil', answer: 'Ezekiel 36:26', difficulty: 2,
          verse: 'Ezekiel 36:26',
          quote: 'Bibigyan ko rin naman kayo ng bagong puso, at lalagyan ko ang loob ninyo ng bagong diwa; at aking aalisin ang batong puso sa inyong katawan, at aking bibigyan kayo ng pusong laman.' },
      ],
    },
    {
      id: 'sd-025', answer: 'Daniel 12:3', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'Daniel 12:3',
          quote: 'And they that be wise shall shine as the brightness of the firmament; and they that turn many to righteousness as the stars for ever and ever.' },
        { type: 'drill', lang: 'fil', answer: 'Daniel 12:3', difficulty: 2,
          verse: 'Daniel 12:3',
          quote: 'At silang pantas ay sisilang na parang ningning ng langit; at silang mangagbabalik ng marami sa katuwiran ay parang mga bituin magpakailan man.' },
      ],
    },
    {
      id: 'sd-026', answer: 'Hosea 6:6', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: 'Hosea 6:6',
          quote: 'For I desired mercy, and not sacrifice; and the knowledge of God more than burnt offerings.' },
        { type: 'drill', lang: 'fil', answer: 'Oseas 6:6', difficulty: 3,
          verse: 'Oseas 6:6',
          quote: 'Sapagka\'t ako\'y nagnanasa ng kaawaan, at hindi hain; at ng pagkakilala sa Dios higit kay sa mga handog na susunugin.' },
      ],
    },
    {
      id: 'sd-027', answer: 'Joel 2:13', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: 'Joel 2:13',
          quote: 'And rend your heart, and not your garments, and turn unto the Lord your God: for he is gracious and merciful, slow to anger, and of great kindness, and repenteth him of the evil.' },
        { type: 'drill', lang: 'fil', answer: 'Joel 2:13', difficulty: 3,
          verse: 'Joel 2:13',
          quote: 'At papagdalamhatiin ninyo ang inyong puso, at hindi ang mga damit ang inyong hapakin, at kayo\'y magsipanumbalik sa Panginoon ninyong Dios; sapagka\'t siya\'y maawain at puspos ng kahabagan, banayad sa pagkagalit, at sagana sa kagandahang-loob, at nagsisisi siya sa kasamaan.' },
      ],
    },
    {
      id: 'sd-028', answer: 'Amos 5:24', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: 'Amos 5:24',
          quote: 'But let judgment run down as waters, and righteousness as a mighty stream.' },
        { type: 'drill', lang: 'fil', answer: 'Amos 5:24', difficulty: 3,
          verse: 'Amos 5:24',
          quote: 'Kundi bumugso ang katarungan na parang tubig, at ang katuwiran na parang malakas na agos.' },
      ],
    },
    {
      id: 'sd-029', answer: 'Obadiah 1:15', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: 'Obadiah 1:15',
          quote: 'For the day of the Lord is near upon all the heathen: as thou hast done, it shall be done unto thee: thy reward shall return upon thine own head.' },
        { type: 'drill', lang: 'fil', answer: 'Obadias 1:15', difficulty: 3,
          verse: 'Obadias 1:15',
          quote: 'Sapagka\'t ang kaarawan ng Panginoon ay malapit na, laban sa lahat ng bansa: kung ano ang iyong gawin, ay siyang gagawin sa iyo; ang iyong gawa ay babalik sa iyong sariling ulo.' },
      ],
    },
    {
      id: 'sd-030', answer: 'Jonah 1:17', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: 'Jonah 1:17',
          quote: 'Now the Lord had prepared a great fish to swallow up Jonah. And Jonah was in the belly of the fish three days and three nights.' },
        { type: 'drill', lang: 'fil', answer: 'Jonas 1:17', difficulty: 3,
          verse: 'Jonas 1:17',
          quote: 'At inihanda ng Panginoon ang isang malaking isda upang lamunin si Jonas; at si Jonas ay napasa tiyan ng isda na tatlong araw at tatlong gabi.' },
      ],
    },
    {
      id: 'sd-031', answer: 'Micah 7:18', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: 'Micah 7:18',
          quote: 'Who is a God like unto thee, that pardoneth iniquity, and passeth by the transgression of the remnant of his heritage? he retaineth not his anger for ever, because he delighteth in mercy.' },
        { type: 'drill', lang: 'fil', answer: 'Mikas 7:18', difficulty: 3,
          verse: 'Mikas 7:18',
          quote: 'Sino ang Dios na gaya mo, na nagpapatawad ng kasamaan, at pinalalagpas ang pagsalansang ng nalabi sa kaniyang mana? hindi niya pinipigil ang kaniyang galit ng magpakailan man, sapagka\'t siya\'y nalulugod sa kagandahang-loob.' },
      ],
    },
    {
      id: 'sd-032', answer: 'Nahum 1:7', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: 'Nahum 1:7',
          quote: 'The Lord is good, a strong hold in the day of trouble; and he knoweth them that trust in him.' },
        { type: 'drill', lang: 'fil', answer: 'Nahum 1:7', difficulty: 3,
          verse: 'Nahum 1:7',
          quote: 'Ang Panginoo\'y mabuti, katibayan sa kaarawan ng kabagabagan; at nakikilala niya yaong nangaglalagak ng kanilang tiwala sa kaniya.' },
      ],
    },
    {
      id: 'sd-033', answer: 'Habakkuk 3:18', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: 'Habakkuk 3:18',
          quote: 'Yet I will rejoice in the Lord, I will joy in the God of my salvation.' },
        { type: 'drill', lang: 'fil', answer: 'Habacuc 3:18', difficulty: 3,
          verse: 'Habacuc 3:18',
          quote: 'Gayon ma\'y magagalak ako sa Panginoon, Ako\'y magagalak sa Dios ng aking kaligtasan.' },
      ],
    },
    {
      id: 'sd-034', answer: 'Zephaniah 3:17', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: 'Zephaniah 3:17',
          quote: 'The Lord thy God in the midst of thee is mighty; he will save, he will rejoice over thee with joy; he will rest in his love, he will joy over thee with singing.' },
        { type: 'drill', lang: 'fil', answer: 'Zefanias 3:17', difficulty: 3,
          verse: 'Zefanias 3:17',
          quote: 'Ang Panginoon mong Dios ay nasa gitna mo, na makapangyarihan na magliligtas; siya\'y magagalak dahil sa iyo na may kagalakan; siya\'y magpapahinga sa kaniyang pagibig; siya\'y magagalak sa iyo na may pagawit.' },
      ],
    },
    {
      id: 'sd-035', answer: 'Haggai 2:8', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: 'Haggai 2:8',
          quote: 'The silver is mine, and the gold is mine, saith the Lord of hosts.' },
        { type: 'drill', lang: 'fil', answer: 'Hagai 2:8', difficulty: 3,
          verse: 'Hagai 2:8',
          quote: 'Ang pilak ay akin, at ang ginto ay akin, sabi ng Panginoon ng mga hukbo.' },
      ],
    },
    {
      id: 'sd-036', answer: 'Zechariah 4:6', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: 'Zechariah 4:6',
          quote: 'Then he answered and spake unto me, saying, This is the word of the Lord unto Zerubbabel, saying, Not by might, nor by power, but by my spirit, saith the Lord of hosts.' },
        { type: 'drill', lang: 'fil', answer: 'Zacarias 4:6', difficulty: 3,
          verse: 'Zacarias 4:6',
          quote: 'Nang magkagayo\'y siya\'y sumagot at nagsalita sa akin, na nagsasabi, Ito ang salita ng Panginoon kay Zorobabel, na sinasabi, Hindi sa pamamagitan ng kalakasan, ni ng kapangyarihan, kundi sa pamamagitan ng aking Espiritu, sabi ng Panginoon ng mga hukbo.' },
      ],
    },
    {
      id: 'sd-037', answer: 'Malachi 3:6', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: 'Malachi 3:6',
          quote: 'For I am the Lord, I change not; therefore ye sons of Jacob are not consumed.' },
        { type: 'drill', lang: 'fil', answer: 'Malachias 3:6', difficulty: 3,
          verse: 'Malachias 3:6',
          quote: 'Sapagka\'t ako, ang Panginoon, ay hindi nababago, kaya\'t kayo, Oh mga anak na lalake ni Jacob ay hindi nangauubos.' },
      ],
    },
    {
      id: 'sd-038', answer: 'Matthew 5:14', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'Matthew 5:14',
          quote: 'Ye are the light of the world. A city that is set on an hill cannot be hid.' },
        { type: 'drill', lang: 'fil', answer: 'Mateo 5:14', difficulty: 1,
          verse: 'Mateo 5:14',
          quote: 'Kayo ang ilaw ng sanglibutan. Ang isang bayan na natatayo sa ibabaw ng isang bundok ay hindi maitatago.' },
      ],
    },
    {
      id: 'sd-039', answer: 'Matthew 24:14', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'Matthew 24:14',
          quote: 'And this gospel of the kingdom shall be preached in all the world for a witness unto all nations; and then shall the end come.' },
        { type: 'drill', lang: 'fil', answer: 'Mateo 24:14', difficulty: 1,
          verse: 'Mateo 24:14',
          quote: 'At ipangangaral ang evangeliong ito ng kaharian sa buong sanglibutan sa pagpapatotoo sa lahat ng mga bansa; at kung magkagayo\'y darating ang wakas.' },
      ],
    },
    {
      id: 'sd-040', answer: 'Mark 16:15', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'Mark 16:15',
          quote: 'And he said unto them, Go ye into all the world, and preach the gospel to every creature.' },
        { type: 'drill', lang: 'fil', answer: 'Marcos 16:15', difficulty: 1,
          verse: 'Marcos 16:15',
          quote: 'At sinabi niya sa kanila, Magsiyaon kayo sa buong sanglibutan, at inyong ipangaral ang evangelio sa lahat ng kinapal.' },
      ],
    },
    {
      id: 'sd-041', answer: 'Luke 2:52', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'Luke 2:52',
          quote: 'And Jesus increased in wisdom and stature, and in favour with God and man.' },
        { type: 'drill', lang: 'fil', answer: 'Lucas 2:52', difficulty: 1,
          verse: 'Lucas 2:52',
          quote: 'At lumalaki si Jesus sa karunungan at sa pangangatawan, at sa pagbibigay lugod sa Dios at sa mga tao.' },
      ],
    },
    {
      id: 'sd-042', answer: 'John 3:16', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'John 3:16',
          quote: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.' },
        { type: 'drill', lang: 'fil', answer: 'Juan 3:16', difficulty: 1,
          verse: 'Juan 3:16',
          quote: 'Sapagka\'t gayon na lamang ang pagsinta ng Dios sa sanglibutan, na ibinigay niya ang kaniyang bugtong na Anak, upang ang sinomang sa kaniya\'y sumampalataya ay huwag mapahamak, kundi magkaroon ng buhay na walang hanggan.' },
      ],
    },
    {
      id: 'sd-043', answer: 'John 15:13', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'John 15:13',
          quote: 'Greater love hath no man than this, that a man lay down his life for his friends.' },
        { type: 'drill', lang: 'fil', answer: 'Juan 15:13', difficulty: 1,
          verse: 'Juan 15:13',
          quote: 'Walang may lalong dakilang pagibig kay sa rito, na ibigay ng isang tao ang kaniyang buhay dahil sa kaniyang mga kaibigan.' },
      ],
    },
    {
      id: 'sd-044', answer: 'Acts 1:8', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'Acts 1:8',
          quote: 'But ye shall receive power, after that the Holy Ghost is come upon you: and ye shall be witnesses unto me both in Jerusalem, and in all Judea, and in Samaria, and unto the uttermost part of the earth.' },
        { type: 'drill', lang: 'fil', answer: 'Mga Gawa 1:8', difficulty: 1,
          verse: 'Mga Gawa 1:8',
          quote: 'Datapuwa\'t tatanggapin ninyo ang kapangyarihan, pagdating sa inyo ng Espiritu Santo: at kayo\'y magiging mga saksi ko sa Jerusalem, at sa buong Judea at Samaria, at hanggang sa kahulihulihang hangganan ng lupa.' },
      ],
    },
    {
      id: 'sd-045', answer: 'Acts 4:12', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'Acts 4:12',
          quote: 'Neither is there salvation in any other: for there is none other name under heaven given among men, whereby we must be saved.' },
        { type: 'drill', lang: 'fil', answer: 'Mga Gawa 4:12', difficulty: 1,
          verse: 'Mga Gawa 4:12',
          quote: 'At sa kanino mang iba ay walang kaligtasan: sapagka\'t walang ibang pangalan sa silong ng langit, na ibinigay sa mga tao, na sukat nating ikaligtas.' },
      ],
    },
    {
      id: 'sd-046', answer: 'Romans 12:2', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'Romans 12:2',
          quote: 'And be not conformed to this world: but be ye transformed by the renewing of your mind, that ye may prove what is that good, and acceptable, and perfect, will of God.' },
        { type: 'drill', lang: 'fil', answer: 'Mga Romano 12:2', difficulty: 1,
          verse: 'Mga Romano 12:2',
          quote: 'At huwag kayong magsiayon sa sanglibutang ito: kundi magiba kayo sa pamamagitan ng pagbabago ng inyong pagiisip, upang mapatunayan ninyo kung alin ang mabuti at kaayaaya at lubos na kalooban ng Dios.' },
      ],
    },
    {
      id: 'sd-047', answer: '1 Corinthians 13:13', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: '1 Corinthians 13:13',
          quote: 'And now abideth faith, hope, charity, these three; but the greatest of these is charity.' },
        { type: 'drill', lang: 'fil', answer: '1 Mga Corinto 13:13', difficulty: 2,
          verse: '1 Mga Corinto 13:13',
          quote: 'Datapuwa\'t ngayo\'y nanatili ang tatlong ito: ang pananampalataya, ang pagasa, at ang pagibig; nguni\'t ang pinakadakila sa mga ito ay ang pagibig.' },
      ],
    },
    {
      id: 'sd-048', answer: '2 Corinthians 5:17', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: '2 Corinthians 5:17',
          quote: 'Therefore if any man be in Christ, he is a new creature: old things are passed away; behold, all things are become new.' },
        { type: 'drill', lang: 'fil', answer: '2 Mga Corinto 5:17', difficulty: 2,
          verse: '2 Mga Corinto 5:17',
          quote: 'Kaya\'t kung ang sinoman ay na kay Cristo, siya\'y bagong nilalang: ang mga dating bagay ay nagsilipas na; narito, sila\'y pawang naging mga bago.' },
      ],
    },
    {
      id: 'sd-049', answer: 'Galatians 6:9', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'Galatians 6:9',
          quote: 'And let us not be weary in well doing: for in due season we shall reap, if we faint not.' },
        { type: 'drill', lang: 'fil', answer: 'Mga Taga-Galacia 6:9', difficulty: 2,
          verse: 'Mga Taga-Galacia 6:9',
          quote: 'At huwag tayong mangapagod sa paggawa ng mabuti: sapagka\'t sa kapanahunan ay magsisipagani tayo, kung hindi tayo manganghihimagod.' },
      ],
    },
    {
      id: 'sd-050', answer: 'Ephesians 6:11', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'Ephesians 6:11',
          quote: 'Put on the whole armour of God, that ye may be able to stand against the wiles of the devil.' },
        { type: 'drill', lang: 'fil', answer: 'Mga Efeso 6:11', difficulty: 2,
          verse: 'Mga Efeso 6:11',
          quote: 'Mangagbihis kayo ng buong kagayakan ng Dios, upang kayo\'y magsitibay laban sa mga lalang ng diablo.' },
      ],
    },
    {
      id: 'sd-051', answer: 'Philippians 4:4', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'Philippians 4:4',
          quote: 'Rejoice in the Lord alway: and again I say, Rejoice.' },
        { type: 'drill', lang: 'fil', answer: 'Mga Taga-Filipos 4:4', difficulty: 2,
          verse: 'Mga Taga-Filipos 4:4',
          quote: 'Mangagalak kayong lagi sa Panginoon: muli kong sasabihin, Mangagalak kayo.' },
      ],
    },
    {
      id: 'sd-052', answer: 'Colossians 3:2', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'Colossians 3:2',
          quote: 'Set your affection on things above, not on things on the earth.' },
        { type: 'drill', lang: 'fil', answer: 'Mga Taga-Colosas 3:2', difficulty: 2,
          verse: 'Mga Taga-Colosas 3:2',
          quote: 'Ilagak ninyo ang inyong pagiisip sa mga bagay na nangasa itaas, huwag sa mga bagay na nangasa ibabaw ng lupa.' },
      ],
    },
    {
      id: 'sd-053', answer: '1 Thessalonians 5:18', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: '1 Thessalonians 5:18',
          quote: 'In every thing give thanks: for this is the will of God in Christ Jesus concerning you.' },
        { type: 'drill', lang: 'fil', answer: '1 Mga Taga-Tesalonica 5:18', difficulty: 2,
          verse: '1 Mga Taga-Tesalonica 5:18',
          quote: 'Sa lahat ng mga bagay ay magpasalamat kayo; sapagka\'t ito ang kalooban ng Dios kay Cristo tungkol sa inyo.' },
      ],
    },
    {
      id: 'sd-054', answer: '2 Thessalonians 3:13', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: '2 Thessalonians 3:13',
          quote: 'But ye, brethren, be not weary in well doing.' },
        { type: 'drill', lang: 'fil', answer: '2 Mga Taga-Tesalonica 3:13', difficulty: 3,
          verse: '2 Mga Taga-Tesalonica 3:13',
          quote: 'Nguni\'t kayo, mga kapatid, huwag kayong mangapagod sa paggawa ng mabuti.' },
      ],
    },
    {
      id: 'sd-055', answer: '1 Timothy 6:12', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: '1 Timothy 6:12',
          quote: 'Fight the good fight of faith, lay hold on eternal life, whereunto thou art also called, and hast professed a good profession before many witnesses.' },
        { type: 'drill', lang: 'fil', answer: '1 Timoteo 6:12', difficulty: 2,
          verse: '1 Timoteo 6:12',
          quote: 'Makipagbaka ka ng mabuting pakikipagbaka ng pananampalataya, manangan ka sa buhay na walang hanggan, na dito\'y tinawag ka, at ipinahayag mo ang mabuting pagpapahayag sa harapan ng maraming mga saksi.' },
      ],
    },
    {
      id: 'sd-056', answer: '2 Timothy 1:7', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: '2 Timothy 1:7',
          quote: 'For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.' },
        { type: 'drill', lang: 'fil', answer: '2 Timoteo 1:7', difficulty: 2,
          verse: '2 Timoteo 1:7',
          quote: 'Sapagka\'t hindi tayo binigyan ng Dios ng espiritu ng katakutan; kundi ng kapangyarihan at ng pagibig at ng kahusayan.' },
      ],
    },
    {
      id: 'sd-057', answer: 'Titus 2:14', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: 'Titus 2:14',
          quote: 'Who gave himself for us, that he might redeem us from all iniquity, and purify unto himself a peculiar people, zealous of good works.' },
        { type: 'drill', lang: 'fil', answer: 'Tito 2:14', difficulty: 3,
          verse: 'Tito 2:14',
          quote: 'Na siyang nagbigay ng kaniyang sarili dahil sa atin, upang tayo\'y matubos niya sa lahat ng mga kasamaan, at malinis niya sa kaniyang sarili ang bayang masikap sa mabubuting gawa, upang maging kaniyang sariling pag-aari.' },
      ],
    },
    {
      id: 'sd-058', answer: 'Philemon 1:7', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: 'Philemon 1:7',
          quote: 'For we have great joy and consolation in thy love, because the bowels of the saints are refreshed by thee, brother.' },
        { type: 'drill', lang: 'fil', answer: 'Filemon 1:7', difficulty: 3,
          verse: 'Filemon 1:7',
          quote: 'Sapagka\'t ako\'y totoong nagalak at naaliw sa iyong pagibig, sapagka\'t ang mga puso ng mga banal ay naginhawahan sa pamamagitan mo, kapatid.' },
      ],
    },
    {
      id: 'sd-059', answer: 'Hebrews 4:12', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'Hebrews 4:12',
          quote: 'For the word of God is quick, and powerful, and sharper than any twoedged sword, piercing even to the dividing asunder of soul and spirit, and of the joints and marrow, and is a discerner of the thoughts and intents of the heart.' },
        { type: 'drill', lang: 'fil', answer: 'Mga Hebreo 4:12', difficulty: 2,
          verse: 'Mga Hebreo 4:12',
          quote: 'Sapagka\'t ang salita ng Dios ay buhay, at mabisa, at matalas kay sa alin mang tabak na may dalawang talim, at bumabaon hanggang sa paghihiwalay ng kaluluwa at espiritu, ng mga kasukasuan at ng utak, at madaling kumilala ng mga pagiisip at mga haka ng puso.' },
      ],
    },
    {
      id: 'sd-060', answer: 'James 4:7', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: 'James 4:7',
          quote: 'Submit yourselves therefore to God. Resist the devil, and he will flee from you.' },
        { type: 'drill', lang: 'fil', answer: 'Santiago 4:7', difficulty: 2,
          verse: 'Santiago 4:7',
          quote: 'Pasakop nga kayo sa Dios; datapuwa\'t magsisalangsang kayo sa diablo, at tatakas siya sa inyo.' },
      ],
    },
    {
      id: 'sd-061', answer: '1 Peter 5:7', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: '1 Peter 5:7',
          quote: 'Casting all your care upon him; for he careth for you.' },
        { type: 'drill', lang: 'fil', answer: '1 Pedro 5:7', difficulty: 2,
          verse: '1 Pedro 5:7',
          quote: 'Na inyong ilagak sa kaniya ang lahat ng inyong kabalisahan, sapagka\'t kayo\'y ipinagmamalasakit niya.' },
      ],
    },
    {
      id: 'sd-062', answer: '2 Peter 3:9', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: '2 Peter 3:9',
          quote: 'The Lord is not slack concerning his promise, as some men count slackness; but is longsuffering to us-ward, not willing that any should perish, but that all should come to repentance.' },
        { type: 'drill', lang: 'fil', answer: '2 Pedro 3:9', difficulty: 2,
          verse: '2 Pedro 3:9',
          quote: 'Hindi mapagpaliban ang Panginoon tungkol sa kaniyang pangako, na gaya ng pagpapalibang ipinalalagay ng iba; kundi mapagpahinuhod sa inyo, na hindi niya ibig na sinoman ay mapahamak, kundi ang lahat ay magsipagsisi.' },
      ],
    },
    {
      id: 'sd-063', answer: '1 John 4:19', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          verse: '1 John 4:19',
          quote: 'We love him, because he first loved us.' },
        { type: 'drill', lang: 'fil', answer: '1 Juan 4:19', difficulty: 2,
          verse: '1 Juan 4:19',
          quote: 'Tayo\'y nagsisiibig, sapagka\'t siya\'y unang umibig sa atin.' },
      ],
    },
    {
      id: 'sd-064', answer: '2 John 1:6', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: '2 John 1:6',
          quote: 'And this is love, that we walk after his commandments. This is the commandment, That, as ye have heard from the beginning, ye should walk in it.' },
        { type: 'drill', lang: 'fil', answer: '2 Juan 1:6', difficulty: 3,
          verse: '2 Juan 1:6',
          quote: 'At ito ang pagibig, na tayo\'y mangagsilakad ayon sa kaniyang mga utos. Ito ang utos, na tayo\'y mangagsilakad sa kaniya, gaya ng inyong narinig nang pasimula.' },
      ],
    },
    {
      id: 'sd-065', answer: '3 John 1:4', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: '3 John 1:4',
          quote: 'I have no greater joy than to hear that my children walk in truth.' },
        { type: 'drill', lang: 'fil', answer: '3 Juan 1:4', difficulty: 3,
          verse: '3 Juan 1:4',
          quote: 'Wala nang dakilang kagalakan sa ganang akin na gaya nito, na marinig na ang aking mga anak ay nagsisilakad sa katotohanan.' },
      ],
    },
    {
      id: 'sd-066', answer: 'Jude 1:21', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          verse: 'Jude 1:21',
          quote: 'Keep yourselves in the love of God, looking for the mercy of our Lord Jesus Christ unto eternal life.' },
        { type: 'drill', lang: 'fil', answer: 'Judas 1:21', difficulty: 3,
          verse: 'Judas 1:21',
          quote: 'Na magsipanatili kayo sa pagibig sa Dios, na inyong asahan ang awa ng ating Panginoong Jesucristo sa ikabubuhay na walang hanggan.' },
      ],
    },
    {
      id: 'sd-067', answer: 'Revelation 3:20', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'Revelation 3:20',
          quote: 'Behold, I stand at the door, and knock: if any man hear my voice, and open the door, I will come in to him, and will sup with him, and he with me.' },
        { type: 'drill', lang: 'fil', answer: 'Pahayag 3:20', difficulty: 1,
          verse: 'Pahayag 3:20',
          quote: 'Narito ako\'y nakatayo sa pintuan at tumutuktok: kung ang sinoman ay duminig ng aking tinig at magbukas ng pinto, ako\'y papasok sa kaniya, at hahapong kasalo niya, at siya\'y kasalo ko.' },
      ],
    },
    {
      id: 'sd-068', answer: 'Revelation 21:4', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          verse: 'Revelation 21:4',
          quote: 'And God shall wipe away all tears from their eyes; and there shall be no more death, neither sorrow, nor crying, neither shall there be any more pain: for the former things are passed away.' },
        { type: 'drill', lang: 'fil', answer: 'Pahayag 21:4', difficulty: 1,
          verse: 'Pahayag 21:4',
          quote: 'At papahirin niya ang bawa\'t luha sa kanilang mga mata; at hindi na magkakaroon ng kamatayan; hindi na magkakaroon pa ng dalamhati, o ng pananambitan man, o ng hirap pa man: ang mga bagay nang una ay naparam na.' },
      ],
    },
    {
      id: 'sd-101', answer: 'Ruth', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          book: 'Ruth',
          bookPlace: { testament: 'Old', position: 8, previous: 'Judges', next: '1 Samuel' } },
        { type: 'drill', lang: 'fil', answer: 'Ruth', difficulty: 2,
          book: 'Ruth',
          bookPlace: { testament: 'Old', position: 8, previous: 'Mga Hukom', next: '1 Samuel' } },
      ],
    },
    {
      id: 'sd-102', answer: 'Esther', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          book: 'Esther',
          bookPlace: { testament: 'Old', position: 17, previous: 'Nehemiah', next: 'Job' } },
        { type: 'drill', lang: 'fil', answer: 'Ester', difficulty: 2,
          book: 'Ester',
          bookPlace: { testament: 'Old', position: 17, previous: 'Nehemias', next: 'Job' } },
      ],
    },
    {
      id: 'sd-103', answer: 'Job', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          book: 'Job',
          bookPlace: { testament: 'Old', position: 18, previous: 'Esther', next: 'Psalms' } },
        { type: 'drill', lang: 'fil', answer: 'Job', difficulty: 2,
          book: 'Job',
          bookPlace: { testament: 'Old', position: 18, previous: 'Ester', next: 'Mga Awit' } },
      ],
    },
    {
      id: 'sd-104', answer: 'Proverbs', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          book: 'Proverbs',
          bookPlace: { testament: 'Old', position: 20, previous: 'Psalms', next: 'Ecclesiastes' } },
        { type: 'drill', lang: 'fil', answer: 'Mga Kawikaan', difficulty: 1,
          book: 'Mga Kawikaan',
          bookPlace: { testament: 'Old', position: 20, previous: 'Mga Awit', next: 'Mangangaral' } },
      ],
    },
    {
      id: 'sd-105', answer: 'Daniel', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          book: 'Daniel',
          bookPlace: { testament: 'Old', position: 27, previous: 'Ezekiel', next: 'Hosea' } },
        { type: 'drill', lang: 'fil', answer: 'Daniel', difficulty: 2,
          book: 'Daniel',
          bookPlace: { testament: 'Old', position: 27, previous: 'Ezekiel', next: 'Oseas' } },
      ],
    },
    {
      id: 'sd-106', answer: 'Obadiah', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          book: 'Obadiah',
          bookPlace: { testament: 'Old', position: 31, previous: 'Amos', next: 'Jonah' } },
        { type: 'drill', lang: 'fil', answer: 'Obadias', difficulty: 3,
          book: 'Obadias',
          bookPlace: { testament: 'Old', position: 31, previous: 'Amos', next: 'Jonas' } },
      ],
    },
    {
      id: 'sd-107', answer: 'Jonah', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          book: 'Jonah',
          bookPlace: { testament: 'Old', position: 32, previous: 'Obadiah', next: 'Micah' } },
        { type: 'drill', lang: 'fil', answer: 'Jonas', difficulty: 3,
          book: 'Jonas',
          bookPlace: { testament: 'Old', position: 32, previous: 'Obadias', next: 'Mikas' } },
      ],
    },
    {
      id: 'sd-108', answer: 'Habakkuk', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          book: 'Habakkuk',
          bookPlace: { testament: 'Old', position: 35, previous: 'Nahum', next: 'Zephaniah' } },
        { type: 'drill', lang: 'fil', answer: 'Habacuc', difficulty: 3,
          book: 'Habacuc',
          bookPlace: { testament: 'Old', position: 35, previous: 'Nahum', next: 'Zefanias' } },
      ],
    },
    {
      id: 'sd-109', answer: 'Malachi', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          book: 'Malachi',
          bookPlace: { testament: 'Old', position: 39, previous: 'Zechariah', next: 'Matthew' } },
        { type: 'drill', lang: 'fil', answer: 'Malachias', difficulty: 3,
          book: 'Malachias',
          bookPlace: { testament: 'Old', position: 39, previous: 'Zacarias', next: 'Mateo' } },
      ],
    },
    {
      id: 'sd-110', answer: 'Mark', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          book: 'Mark',
          bookPlace: { testament: 'New', position: 41, previous: 'Matthew', next: 'Luke' } },
        { type: 'drill', lang: 'fil', answer: 'Marcos', difficulty: 1,
          book: 'Marcos',
          bookPlace: { testament: 'New', position: 41, previous: 'Mateo', next: 'Lucas' } },
      ],
    },
    {
      id: 'sd-111', answer: 'Acts', difficulty: 1,
      variants: [
        { type: 'drill', difficulty: 1,
          book: 'Acts',
          bookPlace: { testament: 'New', position: 44, previous: 'John', next: 'Romans' } },
        { type: 'drill', lang: 'fil', answer: 'Mga Gawa', difficulty: 1,
          book: 'Mga Gawa',
          bookPlace: { testament: 'New', position: 44, previous: 'Juan', next: 'Mga Romano' } },
      ],
    },
    {
      id: 'sd-112', answer: 'Galatians', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          book: 'Galatians',
          bookPlace: { testament: 'New', position: 48, previous: '2 Corinthians', next: 'Ephesians' } },
        { type: 'drill', lang: 'fil', answer: 'Mga Taga-Galacia', difficulty: 2,
          book: 'Mga Taga-Galacia',
          bookPlace: { testament: 'New', position: 48, previous: '2 Mga Corinto', next: 'Mga Efeso' } },
      ],
    },
    {
      id: 'sd-113', answer: 'Philemon', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          book: 'Philemon',
          bookPlace: { testament: 'New', position: 57, previous: 'Titus', next: 'Hebrews' } },
        { type: 'drill', lang: 'fil', answer: 'Filemon', difficulty: 3,
          book: 'Filemon',
          bookPlace: { testament: 'New', position: 57, previous: 'Tito', next: 'Mga Hebreo' } },
      ],
    },
    {
      id: 'sd-114', answer: 'James', difficulty: 2,
      variants: [
        { type: 'drill', difficulty: 2,
          book: 'James',
          bookPlace: { testament: 'New', position: 59, previous: 'Hebrews', next: '1 Peter' } },
        { type: 'drill', lang: 'fil', answer: 'Santiago', difficulty: 2,
          book: 'Santiago',
          bookPlace: { testament: 'New', position: 59, previous: 'Mga Hebreo', next: '1 Pedro' } },
      ],
    },
    {
      id: 'sd-115', answer: 'Jude', difficulty: 3,
      variants: [
        { type: 'drill', difficulty: 3,
          book: 'Jude',
          bookPlace: { testament: 'New', position: 65, previous: '3 John', next: 'Revelation' } },
        { type: 'drill', lang: 'fil', answer: 'Judas', difficulty: 3,
          book: 'Judas',
          bookPlace: { testament: 'New', position: 65, previous: '3 Juan', next: 'Pahayag' } },
      ],
    },
  ],
};

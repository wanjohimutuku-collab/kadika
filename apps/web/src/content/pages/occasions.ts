import type { ContentPageDef } from '../types';

const UPDATED = '2026-10-20';

/**
 * Search landing pages for occasions beyond weddings (SEO strategy, section 6). Every feature
 * named here exists today: per-guest cards, WhatsApp/SMS/paper, replies, QR and number at the
 * door. The occasion type is free text, so "Graduation" or "Kitchen party" can be written in.
 */
export const OCCASION_PAGES: ContentPageDef[] = [
  {
    slug: 'kadi-za-mwaliko-mtandaoni',

    slugEn: 'online-invitations',
    group: 'product',
    schema: 'WebPage',
    updated: UPDATED,
    related: [
      'kadi-za-kidijitali-tanzania',
      'kadi-ya-harusi-mtandaoni',
      'kadi-ya-kuzaliwa',
      'kadi-ya-mahafali',
      'kutuma-kadi-za-mwaliko-whatsapp',
      'usalama-wa-kadi-za-mtandaoni',
    ],
    sw: {
      nav: 'Kadi za mwaliko mtandaoni',
      title: 'Kadi za Mwaliko Mtandaoni kwa Kila Sherehe | Kadi Sasa',
      description:
        'Tengeneza kadi za mwaliko mtandaoni kwa harusi, siku ya kuzaliwa, mahafali na sherehe nyingine. Kila mgeni anapata kadi yake kwa WhatsApp, SMS au karatasi.',
      h1: 'Kadi za mwaliko mtandaoni kwa kila sherehe',
      answer:
        'Kadi ya mwaliko mtandaoni ni mwaliko wa kidijitali unaofunguka kwenye simu kupitia kiungo. Kwenye Kadi Sasa unaandika majina, tarehe na ukumbi, unaingiza wageni, kisha kila mmoja anapata kadi yake kwa WhatsApp, SMS au karatasi, na unaona nani amejibu.',
      sections: [
        {
          id: 'ni-nini',
          h2: 'Kadi ya mwaliko mtandaoni ni nini?',
          blocks: [
            {
              t: 'p',
              text: 'Ni mwaliko unaoonekana kwenye simu badala ya karatasi pekee. Mgeni anaona jina la mwenyeji, tarehe, saa, ukumbi na ramani, kisha anajibu kama atahudhuria. Kadi hiyo inaweza kutumwa kwa WhatsApp, SMS au kiungo.',
            },
          ],
        },
        {
          id: 'sherehe',
          h2: 'Sherehe zinazofaa',
          blocks: [
            {
              t: 'ul',
              items: [
                'Harusi, uchumba na send-off',
                'Kitchen party na bridal shower',
                'Siku ya kuzaliwa',
                'Mahafali na sherehe za kitaaluma',
                'Mikutano na sherehe za kampuni',
                'Mikusanyiko ya familia na ya kidini',
              ],
            },
            {
              t: 'p',
              text: 'Unapounda tukio unachagua aina au kuandika yako mwenyewe, kwa mfano “Mahafali”. Maneno ya kadi yanafuata aina uliyoandika.',
            },
          ],
        },
        {
          id: 'hatua',
          h2: 'Jinsi ya kutengeneza kadi ya mwaliko mtandaoni',
          blocks: [
            {
              t: 'ol',
              items: [
                'Chagua mtindo wa kadi.',
                'Andika majina, tarehe, saa, ukumbi na maelezo mengine.',
                'Hakiki kadi jinsi mgeni atakavyoiona kwenye simu.',
                'Ingiza wageni na uchague njia ya kutuma: WhatsApp, SMS au karatasi.',
                'Tuma, kisha fuatilia nani amefungua na nani amejibu.',
              ],
            },
          ],
        },
        {
          id: 'gharama',
          h2: 'Gharama ni kiasi gani?',
          blocks: [
            {
              t: 'p',
              text: 'Kila tukio linaanza na kadi 5 bure. Baada ya hapo ni TZS 1,500 kwa kadi (1–99), TZS 1,200 (100–499) au TZS 1,000 (500+), na kila kadi ina vikumbusho 4.',
            },
          ],
        },
      ],
      faq: [
        {
          q: 'Kadi ya mwaliko ya kidijitali ni nini?',
          a: 'Ni mwaliko wa kielektroniki unaotumwa mtandaoni badala ya, au pamoja na, kadi ya karatasi. Una majina, tarehe, saa na ukumbi wa tukio.',
        },
        {
          q: 'Naweza kutuma kadi kwa WhatsApp?',
          a: 'Ndiyo. Kila mgeni anapokea kiungo chake cha kadi kwa WhatsApp. Wasio na WhatsApp wanapokea SMS yenye namba ya kadi.',
        },
        {
          q: 'Je, wageni wanahitaji akaunti?',
          a: 'Hapana. Mgeni anafungua kiungo tu na kujibu.',
        },
      ],
    },
    en: {
      nav: 'Digital invitation cards',
      title: 'Digital Invitation Cards for Every Occasion | Kadi Sasa',
      description:
        'Create digital invitation cards for weddings, birthdays, graduations and other events. Every guest gets their own card by WhatsApp, SMS or paper.',
      h1: 'Digital invitation cards for every occasion',
      answer:
        'A digital invitation card is an invitation that opens on a phone from a link. With Kadi Sasa you enter the names, date and venue, add your guests, and each one gets their own card by WhatsApp, SMS or paper while you see who has replied.',
      sections: [
        {
          id: 'what',
          h2: 'What is a digital invitation card?',
          blocks: [
            {
              t: 'p',
              text: 'It is an invitation shown on a phone instead of on paper alone. The guest sees the host, date, time, venue and map, then replies whether they will attend. The card can be sent by WhatsApp, SMS or a link.',
            },
          ],
        },
        {
          id: 'occasions',
          h2: 'Occasions it suits',
          blocks: [
            {
              t: 'ul',
              items: [
                'Weddings, engagements and send-offs',
                'Kitchen parties and bridal showers',
                'Birthdays',
                'Graduations and academic milestones',
                'Meetings and company functions',
                'Family and religious gatherings',
              ],
            },
            {
              t: 'p',
              text: 'When you create an event you pick a type or write your own, for example “Graduation”. The card wording follows the type you wrote.',
            },
          ],
        },
        {
          id: 'steps',
          h2: 'How to make a digital invitation card',
          blocks: [
            {
              t: 'ol',
              items: [
                'Choose a card style.',
                'Enter the names, date, time, venue and other details.',
                'Preview the card the way a guest will see it on a phone.',
                'Add guests and choose how to send: WhatsApp, SMS or paper.',
                'Send, then track who has opened it and who has replied.',
              ],
            },
          ],
        },
        {
          id: 'cost',
          h2: 'What does it cost?',
          blocks: [
            {
              t: 'p',
              text: 'Every event starts with 5 free cards. After that a card costs TZS 1,500 (1–99), TZS 1,200 (100–499) or TZS 1,000 (500+), with 4 reminders included per card.',
            },
          ],
        },
      ],
      faq: [
        {
          q: 'What is a digital invitation card?',
          a: 'It is an electronic invitation sent online instead of, or alongside, a printed card. It carries the names, date, time and venue of the event.',
        },
        {
          q: 'Can I send the card on WhatsApp?',
          a: 'Yes. Each guest receives their own card link on WhatsApp. Guests without WhatsApp receive an SMS with their card number.',
        },
        {
          q: 'Do guests need an account?',
          a: 'No. A guest opens the link and replies.',
        },
      ],
    },
  },
  {
    slug: 'kadi-ya-kuzaliwa',

    slugEn: 'birthday-invitation',
    group: 'product',
    schema: 'WebPage',
    updated: UPDATED,
    related: [
      'kadi-za-kidijitali-tanzania',
      'kadi-za-mwaliko-mtandaoni',
      'kutuma-kadi-za-mwaliko-whatsapp',
      'kusimamia-majibu-ya-rsvp',
      'usalama-wa-kadi-za-mtandaoni',
    ],
    sw: {
      nav: 'Kadi ya siku ya kuzaliwa',
      title: 'Kadi ya Mwaliko wa Siku ya Kuzaliwa | Kadi Sasa',
      description:
        'Tuma kadi ya mwaliko wa siku ya kuzaliwa mtandaoni kwa WhatsApp au SMS. Wageni wanaona tarehe, ukumbi na ramani, na wanakujibu moja kwa moja.',
      h1: 'Kadi ya mwaliko wa siku ya kuzaliwa mtandaoni',
      answer:
        'Unaunda tukio, unaandika “Siku ya kuzaliwa” kama aina, na kuweka tarehe, saa na mahali. Kila mgeni anapokea kadi yake kwa WhatsApp au SMS, anajibu kama atakuja, na wewe unaona idadi ya watakaohudhuria kabla ya sherehe.',
      sections: [
        {
          id: 'taarifa',
          h2: 'Cha kuandika kwenye kadi ya siku ya kuzaliwa',
          blocks: [
            {
              t: 'ul',
              items: [
                'Jina la mwenye sherehe na umri, kama unapenda kuutaja',
                'Tarehe, saa ya kuanza na saa ya kumaliza',
                'Mahali pa sherehe na ramani',
                'Mavazi au mandhari, kama yapo',
                'Namba ya kuwasiliana kwa maswali',
              ],
            },
          ],
        },
        {
          id: 'hatua',
          h2: 'Jinsi ya kutuma',
          blocks: [
            {
              t: 'ol',
              items: [
                'Unda tukio na uandike “Siku ya kuzaliwa” kama aina.',
                'Ingiza wageni kwa kubandika orodha au kuchagua kutoka kwenye anwani.',
                'Tuma kwa WhatsApp, au SMS kwa wasio na WhatsApp.',
                'Fuatilia majibu na idadi ya watu watakaokuja.',
              ],
            },
          ],
        },
      ],
      faq: [
        {
          q: 'Naweza kutuma kadi ya siku ya kuzaliwa kwa WhatsApp?',
          a: 'Ndiyo. Kila mgeni anapokea kiungo chake cha kadi, na anaweza kujibu bila akaunti.',
        },
        {
          q: 'Naweza kuona nani atakuja?',
          a: 'Ndiyo. Majibu ya wageni yanakusanywa mahali pamoja, pamoja na idadi ya watu wanaokuja nao.',
        },
      ],
    },
    en: {
      nav: 'Birthday invitations',
      title: 'Digital Birthday Invitation Cards | Kadi Sasa',
      description:
        'Send a birthday invitation online by WhatsApp or SMS. Guests see the date, venue and map, and reply straight from the card.',
      h1: 'Digital birthday invitation cards',
      answer:
        'You create an event, write “Birthday” as the type, and set the date, time and place. Each guest receives their own card by WhatsApp or SMS, replies whether they will come, and you see the expected headcount before the party.',
      sections: [
        {
          id: 'details',
          h2: 'What to put on a birthday invitation',
          blocks: [
            {
              t: 'ul',
              items: [
                'The name of the person celebrating, and their age if you wish',
                'Date, start time and end time',
                'The place, with a map',
                'Dress code or theme, if there is one',
                'A phone number for questions',
              ],
            },
          ],
        },
        {
          id: 'steps',
          h2: 'How to send it',
          blocks: [
            {
              t: 'ol',
              items: [
                'Create an event and write “Birthday” as the type.',
                'Add guests by pasting a list or picking from contacts.',
                'Send by WhatsApp, or SMS for guests without WhatsApp.',
                'Track replies and the number of people coming.',
              ],
            },
          ],
        },
      ],
      faq: [
        {
          q: 'Can I send a birthday invitation on WhatsApp?',
          a: 'Yes. Each guest receives their own card link and can reply without an account.',
        },
        {
          q: 'Can I see who is coming?',
          a: 'Yes. Replies are collected in one place, with the number of people each guest brings.',
        },
      ],
    },
  },
  {
    slug: 'kadi-ya-kitchen-party',

    slugEn: 'kitchen-party-invitation',
    group: 'product',
    schema: 'WebPage',
    updated: UPDATED,
    related: [
      'kadi-za-kidijitali-tanzania',
      'kadi-ya-send-off',
      'kadi-ya-uchumba',
      'michango-ya-harusi',
      'kadi-za-mwaliko-mtandaoni',
      'usalama-wa-kadi-za-mtandaoni',
    ],
    sw: {
      nav: 'Kadi ya kitchen party',
      title: 'Kadi ya Kitchen Party na Bridal Shower | Kadi Sasa',
      description:
        'Tuma kadi ya kitchen party au bridal shower kwa WhatsApp na SMS. Wageni wanajibu mtandaoni na unafuatilia michango ya kamati kwa kila mgeni.',
      h1: 'Kadi ya kitchen party na bridal shower',
      answer:
        'Unaunda tukio, unaandika “Kitchen party” kama aina, na kuweka tarehe, ukumbi na mavazi. Wageni wanapokea kadi yao kwa WhatsApp au SMS na kujibu mtandaoni, na unaweza kufuatilia michango ya kamati kwa kila mgeni.',
      sections: [
        {
          id: 'taarifa',
          h2: 'Taarifa za kuweka kwenye kadi',
          blocks: [
            {
              t: 'ul',
              items: [
                'Jina la bibi harusi mtarajiwa',
                'Tarehe, saa na ukumbi, pamoja na ramani',
                'Mavazi au rangi ya siku',
                'Mchango uliopendekezwa au zawadi, kama kamati imepanga',
                'Namba ya mwenyekiti wa kamati kwa maswali',
              ],
            },
          ],
        },
        {
          id: 'michango',
          h2: 'Michango ya kamati',
          blocks: [
            {
              t: 'p',
              text: 'Kamati ikiwa na michango, ahadi na malipo yanaonekana kwa kila mgeni. Mgeni analipa moja kwa moja kwa kamati, na mweka hazina anarekodi malipo. Soma zaidi kwenye ukurasa wa michango ya harusi.',
            },
          ],
        },
      ],
      faq: [
        {
          q: 'Naweza kutumia kadi hii kwa bridal shower?',
          a: 'Ndiyo. Unaandika aina ya tukio unayotaka na maneno ya kadi yanafuata.',
        },
        {
          q: 'Wageni wazee wasio na smartphone wataalikwaje?',
          a: 'Wanapokea SMS yenye namba ya kadi, au kadi ya karatasi unayochapisha.',
        },
      ],
    },
    en: {
      nav: 'Kitchen party invitations',
      title: 'Kitchen Party and Bridal Shower Invitations | Kadi Sasa',
      description:
        'Send kitchen party or bridal shower invitations by WhatsApp and SMS. Guests reply online and you can track committee contributions per guest.',
      h1: 'Kitchen party and bridal shower invitations',
      answer:
        'You create an event, write “Kitchen party” as the type, and set the date, venue and dress code. Guests receive their card by WhatsApp or SMS and reply online, and you can track committee contributions for each guest.',
      sections: [
        {
          id: 'details',
          h2: 'What to put on the card',
          blocks: [
            {
              t: 'ul',
              items: [
                'The name of the bride-to-be',
                'Date, time and venue, with a map',
                'Dress code or colour of the day',
                'A suggested contribution or gift, if the committee has agreed one',
                'The committee chairperson’s number for questions',
              ],
            },
          ],
        },
        {
          id: 'contributions',
          h2: 'Committee contributions',
          blocks: [
            {
              t: 'p',
              text: 'If the committee collects contributions, pledges and payments show per guest. Guests pay the committee directly and the treasurer records each payment. Read more on the wedding contributions page.',
            },
          ],
        },
      ],
      faq: [
        {
          q: 'Can I use this for a bridal shower?',
          a: 'Yes. You write the event type you want and the card wording follows it.',
        },
        {
          q: 'How are elders without smartphones invited?',
          a: 'They receive an SMS with their card number, or a paper card you print.',
        },
      ],
    },
  },
  {
    slug: 'kadi-ya-mahafali',

    slugEn: 'graduation-invitation',
    group: 'product',
    schema: 'WebPage',
    updated: UPDATED,
    related: [
      'kadi-za-kidijitali-tanzania',
      'kadi-za-mwaliko-mtandaoni',
      'kadi-ya-kuzaliwa',
      'kutuma-kadi-za-mwaliko-whatsapp',
      'usalama-wa-kadi-za-mtandaoni',
    ],
    sw: {
      nav: 'Kadi ya mahafali',
      title: 'Kadi ya Mwaliko wa Mahafali Mtandaoni | Kadi Sasa',
      description:
        'Alika familia na marafiki kwenye mahafali kwa kadi ya mtandaoni. Tuma kwa WhatsApp au SMS, pokea majibu, na waingize wageni kwa namba ya kadi.',
      h1: 'Kadi ya mwaliko wa mahafali',
      answer:
        'Unaunda tukio na kuandika “Mahafali” kama aina, kisha unaweka tarehe, ukumbi na idadi ya watu kila mgeni anaoruhusiwa kuja nao. Wageni wanapokea kadi kwa WhatsApp au SMS, na siku ya mahafali wanaingia kwa QR au namba ya kadi.',
      sections: [
        {
          id: 'kwa-nini',
          h2: 'Kwa nini kadi ya mtandaoni kwa mahafali',
          blocks: [
            {
              t: 'p',
              text: 'Nafasi za ukumbi wa mahafali mara nyingi ni chache. Kila mgeni akipewa idadi ya watu anaoruhusiwa kuja nao, unaweza kudhibiti idadi ya watakaoingia na kujua mapema nani amethibitisha.',
            },
          ],
        },
        {
          id: 'hatua',
          h2: 'Jinsi ya kutuma',
          blocks: [
            {
              t: 'ol',
              items: [
                'Unda tukio na uandike “Mahafali” kama aina.',
                'Weka tarehe, ukumbi na maelezo kama maegesho au mavazi.',
                'Ingiza wageni na uweke idadi ya watu wanaoruhusiwa kwa kila mmoja.',
                'Tuma kadi na fuatilia majibu.',
              ],
            },
          ],
        },
      ],
      faq: [
        {
          q: 'Naweza kupunguza idadi ya watu kila mgeni anaoleta?',
          a: 'Ndiyo. Kila mgeni ana idadi ya watu wanaoruhusiwa kuja naye, kuanzia mmoja hadi kumi.',
        },
        {
          q: 'Kadi inaweza kutumika kwa mahafali ya shule na chuo?',
          a: 'Ndiyo. Aina ya tukio ni maandishi huru, kwa hiyo unaandika unachohitaji.',
        },
      ],
    },
    en: {
      nav: 'Graduation invitations',
      title: 'Graduation Invitation Cards Online | Kadi Sasa',
      description:
        'Invite family and friends to a graduation with an online card. Send by WhatsApp or SMS, collect replies and admit guests with their card number.',
      h1: 'Graduation invitation cards',
      answer:
        'You create an event and write “Graduation” as the type, then set the date, venue and how many people each guest may bring. Guests receive their card by WhatsApp or SMS, and on the day they enter with their QR or card number.',
      sections: [
        {
          id: 'why',
          h2: 'Why an online card for a graduation',
          blocks: [
            {
              t: 'p',
              text: 'Graduation halls often have limited seats. When each guest is given a number of people they may bring, you can control who enters and know early who has confirmed.',
            },
          ],
        },
        {
          id: 'steps',
          h2: 'How to send it',
          blocks: [
            {
              t: 'ol',
              items: [
                'Create an event and write “Graduation” as the type.',
                'Set the date, venue and details such as parking or dress.',
                'Add guests and set how many people each may bring.',
                'Send the cards and track replies.',
              ],
            },
          ],
        },
      ],
      faq: [
        {
          q: 'Can I limit how many people each guest brings?',
          a: 'Yes. Each guest has a number of people allowed to come with them, from one to ten.',
        },
        {
          q: 'Does it work for school and university graduations?',
          a: 'Yes. The event type is free text, so you write what you need.',
        },
      ],
    },
  },
  {
    slug: 'kadi-za-mwaliko-biashara',

    slugEn: 'business-event-invitations',
    group: 'product',
    schema: 'WebPage',
    published: UPDATED,
    updated: '2026-12-20',
    related: [
      'kadi-za-kidijitali-tanzania',
      'kadi-za-mwaliko-mtandaoni',
      'lango-la-harusi-qr',
      'kusimamia-majibu-ya-rsvp',
      'usalama-wa-kadi-za-mtandaoni',
    ],
    sw: {
      nav: 'Mialiko ya kampuni',
      title: 'Kadi za Mwaliko za Kampuni, Mikutano na Semina | Kadi Sasa',
      description:
        'Tazama mifano ya kadi za mwaliko za kampuni kwa uzinduzi, mikutano, semina na gala dinner. Tuma kwa WhatsApp au SMS, pokea majibu na skani QR mapokezini.',
      h1: 'Kadi za mwaliko za kampuni, mikutano na semina',
      answer:
        'Kadi Sasa inatengeneza kadi za mwaliko za kampuni kwa uzinduzi, mikutano, semina na gala dinner Tanzania. Unachagua muundo, unaingiza orodha ya wageni, na kila mmoja anapata kadi yenye jina na QR yake kwa WhatsApp au SMS. Majibu yanakusanywa mahali pamoja, na mapokezi yanaingiza wageni kwa kuskani QR au kuandika namba.',
      sections: [
        {
          id: 'mifano',
          h2: 'Mifano ya kadi za mwaliko za kampuni',
          blocks: [
            {
              t: 'p',
              text: 'Hizi ni kadi halisi zinazotengenezwa na Kadi Sasa, kwa majina ya mfano. Unachagua muundo na rangi za kampuni yako, kisha kila mgeni anapata kadi yenye jina lake.',
            },
            {
              t: 'cards',
              items: [
                {
                  label: 'Kadi ya mwaliko wa mkutano',
                  hosts: 'Serengeti Tech Summit',
                  eventKind: 'Mkutano',
                  dateISO: '2027-05-14T06:00:00Z',
                  venue: 'Jakaya Kikwete Centre, Dodoma',
                  guest: 'Daniel Massawe',
                  template: 'classic',
                  theme: 'navy-silver',
                  sender: 'Kamati ya maandalizi',
                },
                {
                  label: 'Kadi ya mwaliko wa uzinduzi wa bidhaa',
                  hosts: 'Bidhaa Mpya 2027',
                  eventKind: 'Uzinduzi',
                  dateISO: '2027-06-04T15:00:00Z',
                  venue: 'Mlimani Hall, Dar es Salaam',
                  guest: 'Grace Mollel',
                  template: 'modern',
                  theme: 'emerald-gold',
                  sender: 'Idara ya Masoko',
                },
                {
                  label: 'Kadi ya mwaliko wa gala dinner',
                  hosts: 'Tuzo za Wafanyakazi',
                  eventKind: 'Gala dinner',
                  dateISO: '2027-11-26T16:00:00Z',
                  venue: 'Njiro Gardens, Arusha',
                  guest: 'Joseph Mushi',
                  template: 'baroque-monogram',
                  theme: 'navy-silver',
                  sender: 'Ofisi ya Mkurugenzi',
                  dress: 'Rasmi',
                  message: 'Karibu tusherehekee kazi nzuri ya mwaka huu.',
                },
              ],
            },
          ],
        },
        {
          id: 'faida',
          h2: 'Faida kwa waandaaji',
          blocks: [
            {
              t: 'ul',
              items: [
                'Orodha ya waalikwa na majibu yao mahali pamoja',
                'Kila mgeni ana kadi na QR yake, kwa hiyo kadi iliyosambazwa haitumiki mara mbili',
                'Mapokezi yanaingiza wageni haraka, hata ukumbi usipokuwa na mtandao',
                'Idadi ya waliofika inaonekana wakati wa tukio',
              ],
            },
          ],
        },
        {
          id: 'maneno',
          h2: 'Nini kiandikwe kwenye mwaliko wa hafla ya kampuni?',
          blocks: [
            {
              t: 'p',
              text: 'Mwaliko mzuri wa kampuni ni mfupi na unamwambia mgeni kila anachohitaji ili aamue na afike:',
            },
            {
              t: 'ul',
              items: [
                'Jina la tukio na kampuni inayoalika.',
                'Lengo la tukio kwa sentensi moja.',
                'Tarehe, saa na ukumbi, pamoja na ramani.',
                'Mavazi, kama yanahitajika.',
                'Siku ya mwisho ya kujibu, na mtu wa kuwasiliana naye.',
              ],
            },
            {
              t: 'note',
              text: 'Mfano: “[Kampuni] inakualika kwenye uzinduzi wa [bidhaa], [siku na tarehe], saa [saa], [ukumbi]. Tafadhali thibitisha kabla ya [tarehe]. Mawasiliano: [jina na namba].”',
            },
          ],
        },
        {
          id: 'gharama',
          h2: 'Kadi za mwaliko za kampuni zinagharimu kiasi gani?',
          blocks: [
            {
              t: 'p',
              text: 'Kila tukio linaanza na kadi 5 bure. Baada ya hapo unalipa kwa kadi, na bei inashuka ukinunua kadi nyingi.',
            },
            { t: 'pricing' },
          ],
        },
        {
          id: 'kumbuka',
          h2: 'Kumbuka',
          blocks: [
            {
              t: 'note',
              text: 'Kadi Sasa inashughulikia mialiko ya kidijitali, majibu ya RSVP na mapokezi ya QR bila mtandao kwa makongamano, uzinduzi na hafla za kampuni. Haiuzi tiketi za kulipia wala haina mpangilio wa namba za viti.',
            },
          ],
        },
      ],
      faq: [
        {
          q: 'Naweza kutumia kwa mkutano au uzinduzi wa kampuni?',
          a: 'Ndiyo, kwa mialiko, majibu na kuingiza wageni. Hakuna uuzaji wa tiketi.',
        },
        {
          q: 'Tunaweza kutumia rangi za kampuni yetu?',
          a: 'Ndiyo. Chagua muundo, kisha weka rangi zako kwenye ukurasa wa kadi.',
        },
        {
          q: 'Wageni wanahitaji kupakua programu?',
          a: 'Hapana. Wanafungua kiungo kwenye simu.',
        },
      ],
    },
    en: {
      nav: 'Corporate event invitations',
      title: 'Corporate Event Invitation Cards Tanzania | Kadi Sasa',
      description:
        'See corporate event invitation cards for launches, conferences and gala dinners. Send by WhatsApp or SMS, collect RSVPs and scan QR codes at reception.',
      h1: 'Corporate event invitation cards in Tanzania',
      answer:
        'Kadi Sasa makes corporate event invitation cards for launches, conferences, seminars and gala dinners in Tanzania. You choose a design, add your guest list, and each person gets a card with their own name and QR by WhatsApp or SMS. Replies are collected in one place, and reception admits guests by scanning the QR or typing the number.',
      sections: [
        {
          id: 'samples',
          h2: 'Corporate invitation card samples',
          blocks: [
            {
              t: 'p',
              text: 'These are real cards made by Kadi Sasa, with sample names. You choose a design and your company colours, then every guest gets a card with their own name.',
            },
            {
              t: 'cards',
              items: [
                {
                  label: 'Conference invitation card',
                  hosts: 'Serengeti Tech Summit',
                  eventKind: 'Conference',
                  dateISO: '2027-05-14T06:00:00Z',
                  venue: 'Jakaya Kikwete Centre, Dodoma',
                  guest: 'Daniel Massawe',
                  template: 'classic',
                  theme: 'navy-silver',
                  sender: 'The organising committee',
                },
                {
                  label: 'Product launch invitation card',
                  hosts: 'New Products 2027',
                  eventKind: 'Product launch',
                  dateISO: '2027-06-04T15:00:00Z',
                  venue: 'Mlimani Hall, Dar es Salaam',
                  guest: 'Grace Mollel',
                  template: 'modern',
                  theme: 'emerald-gold',
                  sender: 'The marketing team',
                },
                {
                  label: 'Gala dinner invitation card',
                  hosts: 'Staff Awards 2027',
                  eventKind: 'Gala dinner',
                  dateISO: '2027-11-26T16:00:00Z',
                  venue: 'Njiro Gardens, Arusha',
                  guest: 'Joseph Mushi',
                  template: 'baroque-monogram',
                  theme: 'navy-silver',
                  sender: 'The Director’s office',
                  dress: 'Formal',
                  message: 'Join us to celebrate this year’s best work.',
                },
              ],
            },
          ],
        },
        {
          id: 'benefits',
          h2: 'Benefits for organisers',
          blocks: [
            {
              t: 'ul',
              items: [
                'The guest list and their replies in one place',
                'Each guest has their own card and QR, so a forwarded card cannot be used twice',
                'Reception admits guests quickly, even in a venue without network',
                'Arrival counts are visible during the event',
              ],
            },
          ],
        },
        {
          id: 'wording',
          h2: 'What should you write in a corporate event invitation?',
          blocks: [
            {
              t: 'p',
              text: 'A good company invitation is short and gives the guest everything they need to decide and arrive:',
            },
            {
              t: 'ul',
              items: [
                'The name of the event and the company inviting.',
                'The purpose of the event in one sentence.',
                'The date, time and venue, with a map.',
                'The dress code, if there is one.',
                'The reply-by date and a person to contact.',
              ],
            },
            {
              t: 'note',
              text: 'Example: “[Company] invites you to the launch of [product] on [day and date] at [time], [venue]. Please confirm by [date]. Contact: [name and number].”',
            },
          ],
        },
        {
          id: 'cost',
          h2: 'What does a corporate invitation card cost?',
          blocks: [
            {
              t: 'p',
              text: 'Every event starts with 5 free cards. After that you pay per card, and the price drops when you buy more.',
            },
            { t: 'pricing' },
          ],
        },
        {
          id: 'note',
          h2: 'Good to know',
          blocks: [
            {
              t: 'note',
              text: 'Kadi Sasa handles digital invitations, RSVPs and offline QR reception check-in for conferences, launches and corporate events. It does not sell paid tickets or assign numbered seating.',
            },
          ],
        },
      ],
      faq: [
        {
          q: 'Can I use it for a company meeting or launch?',
          a: 'Yes, for invitations, replies and admitting guests. It does not sell tickets.',
        },
        {
          q: 'Can we use our company colours?',
          a: 'Yes. Pick a design, then set your own colours on the cards page.',
        },
        {
          q: 'Do guests need to download an app?',
          a: 'No. They open the link on their phone.',
        },
      ],
    },
  },
  {
    slug: 'kadi-za-kanisa',
    slugEn: 'church-event-invitations',
    group: 'product',
    schema: 'WebPage',
    updated: UPDATED,
    related: [
      'kadi-za-mwaliko-mtandaoni',
      'kadi-za-mwaliko-biashara',
      'lango-la-harusi-qr',
      'kutuma-kadi-za-mwaliko-whatsapp',
      'usalama-wa-kadi-za-mtandaoni',
    ],
    sw: {
      nav: 'Kadi za kanisa',
      title: 'Kadi za Mwaliko kwa Matukio ya Kanisa | Kadi Sasa',
      description:
        'Tengeneza kadi za mwaliko mtandaoni kwa makongamano, sherehe za kanisa na mikutano ya wakristo. Kila mgeni ana kadi yake, majibu yanakusanywa, na mapokezi yanaskani QR.',
      h1: 'Kadi za mwaliko kwa matukio ya kanisa',
      answer:
        'Kwa kongamano, ubatizo, kuthibitishwa, ibada ya shukrani au sherehe ya kanisa, unaunda tukio, unaingiza orodha ya waalikwa na kila mmoja anapata kadi yake yenye QR. Majibu yanakusanywa mahali pamoja, na watu wa milangoni wanaingiza wageni kwa kuskani QR au kuandika namba.',
      sections: [
        {
          id: 'ni-nini',
          h2: 'Kadi ya kanisa ni nini?',
          blocks: [
            {
              t: 'p',
              text: 'Ni mwaliko wa kidijitali kwa tukio la kanisa. Mgeni anaona jina la kanisa au la familia, aina ya tukio, tarehe, saa, mahali na ramani. Anafungua kiungo kwenye simu, anajibu kama atahudhuria, na siku ya tukio anaonyesha QR au namba yake kwenye mlango.',
            },
          ],
        },
        {
          id: 'matukio',
          h2: 'Matukio yanayofaa',
          blocks: [
            {
              t: 'ul',
              items: [
                'Makongamano na semina za wakristo',
                'Sherehe za ubatizo, kuthibitishwa na kwaresima',
                'Ibada za shukrani na kumbukumbu',
                'Mikutano ya vijana, akina mama au familia za kanisa',
                'Sherehe za kuzindua jengo, nembo au huduma mpya',
              ],
            },
            {
              t: 'p',
              text: 'Unapounda tukio, aina ni maandishi huru — unaweza kuandika "Kongamano", "Ibada ya shukrani" au jina lingine linalolingana na kanisa lako. Maneno ya kadi yanafuata aina uliyoandika.',
            },
          ],
        },
        {
          id: 'faida',
          h2: 'Faida kwa kamati ya kanisa',
          blocks: [
            {
              t: 'ul',
              items: [
                'Orodha ya waalikwa na majibu yao mahali pamoja',
                'Kila mgeni ana kadi yake, kwa hiyo kadi iliyosambazwa haitumiki mara mbili',
                'Mapokezi yanaingiza wageni haraka, hata ukumbi au kanisa lisipokuwa na mtandao',
                'Idadi ya waliofika inaonekana wakati wa tukio',
                'Hakuna anayeulizwa nenosiri au kutuma pesa kwetu — ni mwaliko tu',
              ],
            },
          ],
        },
        {
          id: 'hatua',
          h2: 'Jinsi ya kuanza',
          blocks: [
            {
              t: 'ol',
              items: [
                'Chagua mtindo wa kadi na andika jina la kanisa au la kamati.',
                'Weka tarehe, saa, mahali na ramani.',
                'Ingiza wageni au ingiza orodha kutoka Excel.',
                'Chagua njia ya kutuma: WhatsApp, SMS au karatasi.',
                'Siku ya tukio, mtu wa mlango anaskani QR au anaandika namba.',
              ],
            },
          ],
        },
      ],
      faq: [
        {
          q: 'Naweza kutumia kwa kongamano la watu wengi?',
          a: 'Ndiyo. Kila mgeni anapata kadi yake, hata ikiwa wageni ni mamia au elfu. Mapokezi yanatumia simu moja au zaidi kuingiza wageni, na hata bila mtandao kadi ina namba inayotumika.',
        },
        {
          q: 'Wageni wanahitaji kupakua programu?',
          a: 'Hapana. Wanafungua kiungo kwenye simu. Mwenye simu ndogo anapata SMS yenye namba.',
        },
        {
          q: 'Je kuna uuzaji wa tiketi?',
          a: 'Hapana. Kadi Sasa ni mwaliko tu. Ikiwa tukio linahitaji ada ya kuingia, kamati inakusanya kwa njia yake ya kawaida.',
        },
        {
          q: 'Taarifa za washiriki zinalindwaje?',
          a: 'Majina na simu zipo kwenye akaunti ya kamati pekee, zimefungwa kwa funguo zetu. Hatutoi orodha kwa mtu yeyote.',
        },
      ],
    },
    en: {
      nav: 'Church invitations',
      title: 'Church Event Invitations & Guest Management | Kadi Sasa',
      description:
        'Create digital invitations for conferences, baptisms, thanksgivings and other church events. Every guest gets their own card, replies are collected and QR scans at the door.',
      h1: 'Invitations for church events',
      answer:
        'For a conference, baptism, confirmation, thanksgiving service or church celebration, you create an event, add your guest list and each person receives their own card with a QR. Replies are collected in one place, and ushers admit guests by scanning the QR or typing the guest number.',
      sections: [
        {
          id: 'what',
          h2: 'What is a church invitation?',
          blocks: [
            {
              t: 'p',
              text: 'It is a digital invitation for a church event. The guest sees the church or family name, the type of event, the date, time, venue and a map. They open the link on their phone, reply whether they will attend, and on the day they show their QR or guest number at the door.',
            },
          ],
        },
        {
          id: 'events',
          h2: 'Which events this suits',
          blocks: [
            {
              t: 'ul',
              items: [
                'Conferences, seminars and revivals',
                'Baptisms, confirmations and Lenten services',
                'Thanksgiving and memorial services',
                "Youth, women's or family fellowships",
                'Building, logo or ministry launches',
              ],
            },
            {
              t: 'p',
              text: 'When you create the event, the type is free text — you can write "Conference", "Thanksgiving service" or any wording your church uses. The card copy follows the type you set.',
            },
          ],
        },
        {
          id: 'benefits',
          h2: 'Benefits for the church committee',
          blocks: [
            {
              t: 'ul',
              items: [
                'The guest list and their replies in one place',
                'Each guest has their own card, so a forwarded card cannot be used twice',
                'Ushers admit guests quickly, even when the venue has no network',
                'Arrival counts are visible during the event',
                'No one is asked for a password or to send money to us — it is only an invitation',
              ],
            },
          ],
        },
        {
          id: 'steps',
          h2: 'How to start',
          blocks: [
            {
              t: 'ol',
              items: [
                'Pick a card style and set the church or committee name.',
                'Add the date, time, venue and map.',
                'Add guests one by one or import a list from Excel.',
                'Choose how to send: WhatsApp, SMS or paper.',
                'On the day, an usher scans the QR or types the guest number.',
              ],
            },
          ],
        },
      ],
      faq: [
        {
          q: 'Can I use it for a large conference?',
          a: 'Yes. Every guest gets their own card, whether you invite hundreds or thousands. Reception can run on one phone or several, and each card has a number that still works when the venue has no network.',
        },
        {
          q: 'Do guests need to download an app?',
          a: 'No. They open the link on their phone. A guest on a feature phone gets an SMS with a guest number.',
        },
        {
          q: 'Does it sell tickets?',
          a: 'No. Kadi Sasa is only an invitation. If the event has an entry fee, the committee collects it the way it already does.',
        },
        {
          q: 'How is guest information protected?',
          a: "Guest names and phone numbers stay in the committee's own account, encrypted with our keys. We never hand the list to anyone.",
        },
      ],
    },
  },
];

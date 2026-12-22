import type { ContentPageDef } from '../types';

const UPDATED = '2026-10-15';

export const PRODUCT_PAGES: ContentPageDef[] = [
  {
    slug: 'kadi-ya-harusi-mtandaoni',
    slugEn: 'online-wedding-invitation',
    group: 'product',
    schema: 'WebPage',
    published: UPDATED,
    updated: '2026-12-20',
    related: [
      'kadi-za-kidijitali-tanzania',
      'kadi-ya-mchango',
      'michango-ya-harusi',
      'usalama-wa-kadi-za-mtandaoni',
      'lango-la-harusi-qr',
      'kadi-ya-harusi-bila-smartphone',
    ],
    sw: {
      nav: 'Kadi ya mwaliko wa harusi',
      title: 'Kadi ya Mwaliko wa Harusi: Mifano na Bei | Kadi Sasa',
      description:
        'Tazama mifano ya kadi za harusi, chagua muundo na umtumie kila mgeni kadi ya mwaliko wa harusi yenye jina lake kwa WhatsApp, SMS au karatasi. Kadi 5 bure.',
      h1: 'Kadi ya mwaliko wa harusi yenye jina la kila mgeni',
      answer:
        'Tengeneza kadi ya mwaliko wa harusi mtandaoni na Kadi Sasa. Unachagua muundo, unaandika majina, tarehe na ukumbi, kisha kila mgeni anapata kadi yenye jina lake kwa WhatsApp, SMS au karatasi. Kila kadi ina QR na namba fupi, na unaona nani amejibu na nani ameingia langoni.',
      sections: [
        {
          id: 'mifano',
          h2: 'Mifano ya kadi za harusi',
          blocks: [
            {
              t: 'p',
              text: 'Hizi ni kadi halisi zinazotengenezwa na Kadi Sasa, kwa majina ya mfano. Unachagua muundo na rangi, kisha kila mgeni anapata kadi ya mwaliko wa harusi yenye jina lake.',
            },
            {
              t: 'cards',
              items: [
                {
                  label: 'Kadi ya mwaliko wa harusi kutoka kwa familia',
                  hosts: 'Asha & Juma',
                  eventKind: 'harusi',
                  dateISO: '2027-02-20T14:00:00Z',
                  venue: 'Mwanga Hall, Kibaha',
                  guest: 'Mwanaidi Komba',
                  template: 'family-invite',
                  theme: 'emerald-gold',
                  sender: 'Familia ya Bw. na Bi. Salim',
                },
                {
                  label: 'Kadi ya harusi yenye maua ya kona',
                  hosts: 'Neema & Baraka',
                  eventKind: 'harusi',
                  dateISO: '2027-03-06T13:00:00Z',
                  venue: 'Mlimani Hall, Dar es Salaam',
                  guest: 'Bakari Hassan',
                  template: 'floral-corner',
                  theme: 'rose-sage',
                },
                {
                  label: 'Kadi ya harusi yenye tao la mandala',
                  hosts: 'Rehema & Daudi',
                  eventKind: 'harusi',
                  dateISO: '2027-03-13T12:00:00Z',
                  venue: 'Njiro Gardens, Arusha',
                  guest: 'Amina Juma',
                  template: 'mandala-arch',
                  theme: 'terracotta',
                },
                {
                  label: 'Kadi ya harusi yenye herufi za majina',
                  hosts: 'Zainab & Salim',
                  eventKind: 'harusi',
                  dateISO: '2027-04-03T10:00:00Z',
                  venue: 'Forodhani Hall, Zanzibar',
                  guest: 'Khadija Ali',
                  template: 'baroque-monogram',
                  theme: 'navy-silver',
                },
                {
                  label: 'Kadi ya harusi yenye tao la maua ya porini',
                  hosts: 'Grace & Emmanuel',
                  eventKind: 'harusi',
                  dateISO: '2027-04-17T12:00:00Z',
                  venue: 'Isamilo Hall, Mwanza',
                  guest: 'Joseph Mushi',
                  template: 'wildflower-arch',
                  theme: 'rose-sage',
                },
                {
                  label: 'Kadi ya harusi yenye mapambo ya maua',
                  hosts: 'Fatma & Idris',
                  eventKind: 'harusi',
                  dateISO: '2027-05-01T14:00:00Z',
                  venue: 'Bahari Hall, Tanga',
                  guest: 'Halima Said',
                  template: 'botanical',
                  theme: 'terracotta',
                },
              ],
            },
          ],
        },
        {
          id: 'ni-nini',
          h2: 'Kadi ya harusi mtandaoni ni nini?',
          blocks: [
            {
              t: 'p',
              text: 'Ni mwaliko wa harusi wa kidijitali unaofunguka kwenye simu kupitia kiungo. Mgeni anaona majina ya wanandoa, tarehe, saa, ukumbi na ramani, na anajibu kama atahudhuria. Tofauti na picha ya mwaliko inayotumwa kwenye kundi la WhatsApp, kila mgeni anapata kadi yake mwenyewe, kwa hiyo unajua nani amepokea na nani amejibu.',
            },
            {
              t: 'p',
              text: 'Kadi ya Kadi Sasa pia ina QR na namba fupi, kwa mfano KH-4826. Hizi mbili ndizo zinazotumika langoni siku ya harusi.',
            },
          ],
        },
        {
          id: 'hatua',
          h2: 'Jinsi ya kutuma kadi za harusi kwa wageni wote',
          blocks: [
            {
              t: 'ol',
              items: [
                'Unda harusi: majina, tarehe, ukumbi na mtindo wa kadi.',
                'Ingiza wageni kwa kubandika orodha, kupakia CSV au kuchagua kutoka kwenye anwani za simu. Namba zinasafishwa kuwa +255 na marudio yanaondolewa.',
                'Chagua njia: WhatsApp kwa wenye smartphone, SMS kwa wengine, na PDF ya kuchapisha kwa wazee.',
                'Tuma. Unaona hali ya kila kadi: imetumwa, imefika, imefunguliwa, imethibitishwa.',
                'Siku ya harusi, kamati inaskani QR au kuandika namba langoni.',
              ],
            },
          ],
        },
        {
          id: 'unachopata',
          h2: 'Unachopata',
          blocks: [
            {
              t: 'table',
              head: ['Kipengele', 'Faida kwako'],
              rows: [
                ['Kadi ya kila mgeni', 'Unajua nani amefungua na nani amejibu'],
                ['QR na namba fupi', 'Kuingia langoni kunaenda haraka, hata QR ikishindwa'],
                [
                  'WhatsApp, SMS na karatasi',
                  'Wageni wote wanafikiwa, wakiwemo wazee na wasio na smartphone',
                ],
                ['Michango kwenye kadi', 'Ahadi na malipo yanaonekana kwa kila mgeni'],
                ['Lango bila mtandao', 'Ukumbi usio na mtandao hauzuii kuingiza wageni'],
                ['Vikumbusho', 'Wageni wasiojibu wanakumbushwa mara chache, kwa heshima'],
              ],
            },
          ],
        },
        {
          id: 'karatasi',
          h2: 'Je, kadi ya karatasi bado inahitajika?',
          blocks: [
            {
              t: 'p',
              text: 'Ndiyo, kwa wazee wengi. Kadi Sasa inatengeneza PDF ya kadi zote, kila moja ikiwa na jina la mgeni, QR kubwa ya kutosha kuskaniwa na namba. Unachapisha kwa mchapishaji yeyote. Kadi ya karatasi na ile ya simu zinatumia QR ileile, kwa hiyo mgeni mmoja hawezi kuingia mara mbili.',
            },
          ],
        },
        {
          id: 'gharama',
          h2: 'Kadi za mwaliko wa harusi zinagharimu kiasi gani?',
          blocks: [
            {
              t: 'p',
              text: 'Kila tukio linaanza na kadi 5 bure. Baada ya hapo unalipa kwa kadi, na bei inashuka ukinunua kadi nyingi.',
            },
            { t: 'pricing' },
          ],
        },
      ],
      faq: [
        {
          q: 'Je, ninahitaji kuwa na akaunti ya mtandaoni ili kutuma kadi?',
          a: 'Unaingia kwa namba ya simu na namba ya uthibitisho kwa SMS. Wageni hawahitaji akaunti; wanafungua kiungo tu.',
        },
        {
          q: 'Kadi ya mtandaoni inaweza kutumika kwa harusi ya kanisani au ya msikitini?',
          a: 'Ndiyo. Unaandika ukumbi, saa na maelezo yoyote unayotaka, na unaweza kuongeza salamu yako mwenyewe kwenye kadi.',
        },
        {
          q: 'Mgeni mmoja anaweza kuingia na watu wangapi?',
          a: 'Kila mgeni anapewa idadi ya watu wanaoruhusiwa kuingia naye, kuanzia mmoja hadi kumi. Kadi inaonyesha idadi hiyo.',
        },
        {
          q: 'Je, ninaweza kubadilisha rangi na mtindo wa kadi?',
          a: 'Ndiyo. Chagua muundo kwenye mifano iliyo juu, kisha badilisha rangi. Sehemu ya QR huwa nyeusi kwenye mandhari nyeupe ili iskaniwe vizuri.',
        },
      ],
    },
    en: {
      nav: 'Digital wedding cards',
      title: 'Digital Wedding Invitations Tanzania | Kadi Sasa',
      description:
        'Send wedding cards by WhatsApp, SMS or paper. Every guest gets their own QR and number, replies and contributions are tracked, and the gate works offline.',
      h1: 'Digital wedding invitations that reach every guest',
      answer:
        'Kadi Sasa is a Tanzanian service for digital wedding invitations. You add your guest list, and each guest gets their own card by WhatsApp, SMS or paper with a QR and a short number. You see who replied, who contributed and who arrived at the gate.',
      sections: [
        {
          id: 'samples',
          h2: 'Wedding invitation card designs',
          blocks: [
            {
              t: 'p',
              text: 'These are real cards made by Kadi Sasa, with sample names. You choose a design and colours, then every guest gets a wedding invitation card with their own name.',
            },
            {
              t: 'cards',
              items: [
                {
                  label: 'Wedding invitation card from the family',
                  hosts: 'Asha & Juma',
                  eventKind: 'harusi',
                  dateISO: '2027-02-20T14:00:00Z',
                  venue: 'Mwanga Hall, Kibaha',
                  guest: 'Mwanaidi Komba',
                  template: 'family-invite',
                  theme: 'emerald-gold',
                  sender: 'The family of Mr and Mrs Salim',
                },
                {
                  label: 'Wedding card with floral corners',
                  hosts: 'Neema & Baraka',
                  eventKind: 'harusi',
                  dateISO: '2027-03-06T13:00:00Z',
                  venue: 'Mlimani Hall, Dar es Salaam',
                  guest: 'Bakari Hassan',
                  template: 'floral-corner',
                  theme: 'rose-sage',
                },
                {
                  label: 'Wedding card with a mandala arch',
                  hosts: 'Rehema & Daudi',
                  eventKind: 'harusi',
                  dateISO: '2027-03-13T12:00:00Z',
                  venue: 'Njiro Gardens, Arusha',
                  guest: 'Amina Juma',
                  template: 'mandala-arch',
                  theme: 'terracotta',
                },
                {
                  label: 'Wedding card with a monogram',
                  hosts: 'Zainab & Salim',
                  eventKind: 'harusi',
                  dateISO: '2027-04-03T10:00:00Z',
                  venue: 'Forodhani Hall, Zanzibar',
                  guest: 'Khadija Ali',
                  template: 'baroque-monogram',
                  theme: 'navy-silver',
                },
                {
                  label: 'Wedding card with a wildflower arch',
                  hosts: 'Grace & Emmanuel',
                  eventKind: 'harusi',
                  dateISO: '2027-04-17T12:00:00Z',
                  venue: 'Isamilo Hall, Mwanza',
                  guest: 'Joseph Mushi',
                  template: 'wildflower-arch',
                  theme: 'rose-sage',
                },
                {
                  label: 'Wedding card with floral borders',
                  hosts: 'Fatma & Idris',
                  eventKind: 'harusi',
                  dateISO: '2027-05-01T14:00:00Z',
                  venue: 'Bahari Hall, Tanga',
                  guest: 'Halima Said',
                  template: 'botanical',
                  theme: 'terracotta',
                },
              ],
            },
          ],
        },
        {
          id: 'what',
          h2: 'What is a digital wedding invitation?',
          blocks: [
            {
              t: 'p',
              text: 'It is an invitation that opens on a phone from a link. The guest sees the couple, date, time, venue and map, and replies whether they will attend. Unlike one image posted in a WhatsApp group, every guest gets their own card, so you know who received it and who answered.',
            },
            {
              t: 'p',
              text: 'A Kadi Sasa card also carries a QR and a short number such as KH-4826. Those two are what the gate uses on the day.',
            },
          ],
        },
        {
          id: 'steps',
          h2: 'How to send wedding cards to all your guests',
          blocks: [
            {
              t: 'ol',
              items: [
                'Create the wedding: names, date, venue and card style.',
                'Add guests by pasting a list, uploading a CSV or picking from phone contacts. Numbers are cleaned to +255 and duplicates removed.',
                'Choose the channel: WhatsApp for smartphones, SMS for everyone else, and a printable PDF for elders.',
                'Send. You see the status of each card: sent, delivered, opened, confirmed.',
                'On the day, the committee scans the QR or types the number at the gate.',
              ],
            },
          ],
        },
        {
          id: 'get',
          h2: 'What you get',
          blocks: [
            {
              t: 'table',
              head: ['Feature', 'Why it helps'],
              rows: [
                ['A card per guest', 'You know who opened it and who replied'],
                ['QR and short number', 'Fast entry, and a fallback if the QR fails'],
                ['WhatsApp, SMS and paper', 'Reaches elders and guests without a smartphone'],
                ['Contributions on the card', 'Pledges and payments show per guest'],
                ['Offline gate', 'A venue without network does not stop entry'],
                ['Reminders', 'Guests who have not replied are nudged a few times, politely'],
              ],
            },
          ],
        },
        {
          id: 'paper',
          h2: 'Do you still need paper cards?',
          blocks: [
            {
              t: 'p',
              text: 'For many elders, yes. Kadi Sasa produces a PDF of all cards, each with the guest name, a QR large enough to scan and the number. Print it at any printer. Paper and phone cards use the same QR, so one guest cannot enter twice.',
            },
          ],
        },
        {
          id: 'cost',
          h2: 'What does a wedding invitation card cost?',
          blocks: [
            {
              t: 'p',
              text: 'Every event starts with 5 free cards. After that you pay per card, and the price drops when you buy more.',
            },
            { t: 'pricing' },
          ],
        },
      ],
      faq: [
        {
          q: 'Do I need an account to send cards?',
          a: 'You sign in with your phone number and an SMS code. Guests need no account; they just open the link.',
        },
        {
          q: 'Does it work for church and mosque weddings?',
          a: 'Yes. You write the venue, time and any details you like, and you can add your own greeting to the card.',
        },
        {
          q: 'How many people can one guest bring?',
          a: 'Each guest is given a number of people allowed to enter with them, from one to ten. The card shows that number.',
        },
        {
          q: 'Can I change the colours and style?',
          a: 'Yes. Pick a design from the samples above, then change the colours. The QR area is always black on white so it scans reliably.',
        },
      ],
    },
  },
  {
    // Contribution cards (ADR 029, 041, 043). Suggested amounts and a last day exist in the card content
    // schema but organisers have no field for them yet, so this page does not promise them.
    slug: 'kadi-ya-mchango',
    slugEn: 'contribution-card',
    group: 'product',
    schema: 'WebPage',
    published: '2026-12-20',
    updated: '2026-12-20',
    related: [
      'michango-ya-harusi',
      'kadi-ya-harusi-mtandaoni',
      'kadi-ya-send-off',
      'kamusi-ya-harusi',
      'usalama-wa-kadi-za-mtandaoni',
    ],
    sw: {
      nav: 'Kadi ya mchango',
      title: 'Kadi ya Mchango wa Harusi na Send-off | Kadi Sasa',
      description:
        'Tengeneza kadi ya mchango wa harusi au send-off yenye jina la kila mgeni. Tazama mifano, itume kwa WhatsApp au SMS, kisha fuatilia ahadi na malipo.',
      h1: 'Kadi ya mchango wa harusi na send-off',
      answer:
        'Kadi ya mchango ni kadi inayomwomba mgeni kuchangia sherehe. Kwenye Kadi Sasa kila mgeni anapata kadi yenye jina lake kwa WhatsApp au SMS. Akiifungua anaona ahadi yake, salio na mahali pa kutuma mchango. Kadi hii haina QR wala swali la kuhudhuria, kwa hiyo unaweza kuituma kabla ya mwaliko.',
      sections: [
        {
          id: 'mifano',
          h2: 'Mifano ya kadi za mchango',
          blocks: [
            {
              t: 'p',
              text: 'Hizi ni kadi halisi zinazotengenezwa na Kadi Sasa, kwa majina ya mfano. Unachagua muundo na rangi, na kila mgeni anapata kadi yenye jina lake.',
            },
            {
              t: 'cards',
              items: [
                {
                  label: 'Kadi ya mchango wa harusi',
                  hosts: 'Asha & Juma',
                  eventKind: 'harusi',
                  dateISO: '2027-02-20T14:00:00Z',
                  venue: 'Mwanga Hall, Kibaha',
                  guest: 'Mwanaidi Komba',
                  template: 'family-invite',
                  theme: 'emerald-gold',
                  sender: 'Familia ya Bw. na Bi. Salim',
                  contribution: true,
                },
                {
                  label: 'Kadi ya mchango wa send-off',
                  hosts: 'Neema',
                  eventKind: 'send-off',
                  dateISO: '2027-03-06T15:00:00Z',
                  venue: 'Mlimani Hall, Dar es Salaam',
                  guest: 'Bakari Hassan',
                  template: 'floral-corner',
                  theme: 'rose-sage',
                  contribution: true,
                },
                {
                  label: 'Kadi ya mchango yenye tao la maua',
                  hosts: 'Rehema & Daudi',
                  eventKind: 'harusi',
                  dateISO: '2027-03-13T12:00:00Z',
                  venue: 'Njiro Gardens, Arusha',
                  guest: 'Amina Juma',
                  template: 'wildflower-arch',
                  theme: 'terracotta',
                  contribution: true,
                },
              ],
            },
          ],
        },
        {
          id: 'tofauti',
          h2: 'Kadi ya mchango na kadi ya mwaliko zinatofautianaje?',
          blocks: [
            {
              t: 'p',
              text: 'Kadi ya mchango inaomba mchango tu. Kadi ya mwaliko inamwalika mgeni na haitaji pesa, kwa hiyo hakuna mgeni anayehisi kwamba lazima achangie ndipo aalikwe.',
            },
            {
              t: 'table',
              head: ['Kipengele', 'Kadi ya mchango', 'Kadi ya mwaliko'],
              rows: [
                ['Kazi yake', 'Kuomba mchango', 'Kumwalika mgeni'],
                ['Mgeni anajibu kama atahudhuria', 'Hapana', 'Ndiyo'],
                ['QR ya kuingilia langoni', 'Hapana', 'Ndiyo'],
                ['Ahadi, malipo na salio', 'Ndiyo', 'Hapana'],
                ['Namba za kutuma mchango', 'Ndiyo', 'Hapana'],
                ['PDF ya kuchapisha', 'Hapana', 'Ndiyo'],
              ],
            },
          ],
        },
        {
          id: 'hatua',
          h2: 'Jinsi ya kutengeneza na kutuma kadi ya mchango',
          blocks: [
            {
              t: 'ol',
              items: [
                'Unda tukio na uandike aina yake, kwa mfano “Harusi” au “Send-off”.',
                'Kwenye Mipangilio, washa michango na uandike mahali pa kutuma: M-Pesa, Lipa Namba au akaunti ya benki ya wenye sherehe.',
                'Ingiza wageni unaotaka kuwaomba mchango na uwachagulie “Kadi ya mchango”.',
                'Tuma kadi za mchango peke yake kwa WhatsApp au SMS.',
                'Rekodi kila ahadi na malipo, kisha wakumbushe wenye salio kwa heshima.',
                'Ukiwa tayari kualika, mbadilishie mgeni kadi iwe ya mwaliko na umtumie.',
              ],
            },
          ],
        },
        {
          id: 'pesa',
          h2: 'Pesa za mchango zinaenda wapi?',
          blocks: [
            {
              t: 'p',
              text: 'Zinaenda moja kwa moja kwa wenye sherehe. Kadi Sasa haishiki pesa za michango na haichukui asilimia yoyote. Mgeni anatuma kwa namba unazoziweka, kisha kamati inaandika malipo yake. Hatumwombi mgeni PIN wala nenosiri.',
            },
            {
              t: 'links',
              items: [
                {
                  slug: 'michango-ya-harusi',
                  label: 'Michango ya harusi',
                  text: 'jinsi ya kufuatilia ahadi, malipo na salio la kila mgeni.',
                },
                {
                  slug: 'kadi-ya-harusi-mtandaoni',
                  label: 'Kadi ya mwaliko wa harusi',
                  text: 'mifano ya kadi na jinsi ya kuwaalika wageni.',
                },
                {
                  slug: 'kadi-ya-send-off',
                  label: 'Kadi ya send-off',
                  text: 'mwaliko, majibu na michango ya send-off.',
                },
              ],
            },
          ],
        },
        {
          id: 'gharama',
          h2: 'Kadi ya mchango inagharimu kiasi gani?',
          blocks: [
            {
              t: 'p',
              text: 'Bei ni ileile ya kadi za mwaliko, na kadi 5 za kwanza za kila tukio ni bure.',
            },
            { t: 'pricing' },
          ],
        },
      ],
      faq: [
        {
          q: 'Naweza kutuma kadi ya mchango kabla ya kadi ya mwaliko?',
          a: 'Ndiyo. Unachagua kutuma kadi za mchango peke yake. Baadaye unaweza kumbadilishia mgeni huyohuyo kadi iwe ya mwaliko na kumtumia.',
        },
        {
          q: 'Maneno gani yanaandikwa kwenye kadi ya mchango?',
          a: 'Baada ya kumsalimu mgeni kwa jina, kadi inasema: “Tunakuomba uchangie katika harusi ya Asha & Juma. Mchango wako, mdogo au mkubwa, unatusaidia kufanikisha siku hii. Asante kwa kuwa nasi.”',
        },
        {
          q: 'Je, wageni wengine wataona nimechangia kiasi gani?',
          a: 'Hapana. Kila mgeni anaona ahadi na malipo yake mwenyewe. Orodha kamili inaonekana kwa mwenyeji na wanakamati walioidhinishwa.',
        },
        {
          q: 'Naweza kuchapisha kadi ya mchango?',
          a: 'PDF ya kuchapisha ina kadi za mwaliko pekee. Kadi ya mchango inatumwa kwenye simu kwa WhatsApp au SMS.',
        },
      ],
    },
    en: {
      nav: 'Contribution cards',
      title: 'Wedding and Send-off Contribution Cards | Kadi Sasa',
      description:
        'Make a wedding or send-off contribution card with each guest’s name. See samples, send it by WhatsApp or SMS, then track pledges and payments.',
      h1: 'Contribution cards for weddings and send-offs',
      answer:
        'A contribution card (kadi ya mchango) asks a guest to contribute to a celebration. With Kadi Sasa each guest gets a card with their own name by WhatsApp or SMS. When they open it they see their pledge, balance and where to send the money. It has no QR and no attendance question, so you can send it before the invitation.',
      sections: [
        {
          id: 'samples',
          h2: 'Contribution card samples',
          blocks: [
            {
              t: 'p',
              text: 'These are real cards made by Kadi Sasa, with sample names. You choose a design and colours, and every guest gets a card with their own name.',
            },
            {
              t: 'cards',
              items: [
                {
                  label: 'Wedding contribution card',
                  hosts: 'Asha & Juma',
                  eventKind: 'harusi',
                  dateISO: '2027-02-20T14:00:00Z',
                  venue: 'Mwanga Hall, Kibaha',
                  guest: 'Mwanaidi Komba',
                  template: 'family-invite',
                  theme: 'emerald-gold',
                  sender: 'The family of Mr and Mrs Salim',
                  contribution: true,
                },
                {
                  label: 'Send-off contribution card',
                  hosts: 'Neema',
                  eventKind: 'send-off',
                  dateISO: '2027-03-06T15:00:00Z',
                  venue: 'Mlimani Hall, Dar es Salaam',
                  guest: 'Bakari Hassan',
                  template: 'floral-corner',
                  theme: 'rose-sage',
                  contribution: true,
                },
                {
                  label: 'Contribution card with a floral arch',
                  hosts: 'Rehema & Daudi',
                  eventKind: 'harusi',
                  dateISO: '2027-03-13T12:00:00Z',
                  venue: 'Njiro Gardens, Arusha',
                  guest: 'Amina Juma',
                  template: 'wildflower-arch',
                  theme: 'terracotta',
                  contribution: true,
                },
              ],
            },
          ],
        },
        {
          id: 'difference',
          h2: 'How is a contribution card different from an invitation?',
          blocks: [
            {
              t: 'p',
              text: 'A contribution card only asks for a contribution. An invitation invites the guest and never mentions money, so nobody feels they must contribute to be invited.',
            },
            {
              t: 'table',
              head: ['Feature', 'Contribution card', 'Invitation card'],
              rows: [
                ['What it does', 'Asks for a contribution', 'Invites the guest'],
                ['Guest replies about attending', 'No', 'Yes'],
                ['QR for the gate', 'No', 'Yes'],
                ['Pledge, payments and balance', 'Yes', 'No'],
                ['Where to send a contribution', 'Yes', 'No'],
                ['Printable PDF', 'No', 'Yes'],
              ],
            },
          ],
        },
        {
          id: 'steps',
          h2: 'How to make and send a contribution card',
          blocks: [
            {
              t: 'ol',
              items: [
                'Create the event and write its kind, for example “Wedding” or “Send-off”.',
                'In Settings, switch on contributions and add where to send them: the hosts’ own M-Pesa, Lipa Namba or bank account.',
                'Add the guests you want to ask and choose “Contribution card” for them.',
                'Send the contribution cards on their own by WhatsApp or SMS.',
                'Record each pledge and payment, then politely remind guests who have a balance.',
                'When you are ready to invite, change the guest’s card to an invitation and send it.',
              ],
            },
          ],
        },
        {
          id: 'money',
          h2: 'Where does the money go?',
          blocks: [
            {
              t: 'p',
              text: 'It goes straight to the hosts. Kadi Sasa never holds contribution money and takes no percentage. The guest sends it to the numbers you add, then the committee records the payment. We never ask a guest for a PIN or password.',
            },
            {
              t: 'links',
              items: [
                {
                  slug: 'michango-ya-harusi',
                  label: 'Wedding contributions',
                  text: 'how to track each guest’s pledge, payments and balance.',
                },
                {
                  slug: 'kadi-ya-harusi-mtandaoni',
                  label: 'Wedding invitation cards',
                  text: 'card samples and how to invite your guests.',
                },
                {
                  slug: 'kadi-ya-send-off',
                  label: 'Send-off invitations',
                  text: 'invitations, replies and contributions for a send-off.',
                },
              ],
            },
          ],
        },
        {
          id: 'cost',
          h2: 'What does a contribution card cost?',
          blocks: [
            {
              t: 'p',
              text: 'The price is the same as for invitation cards, and the first 5 cards of every event are free.',
            },
            { t: 'pricing' },
          ],
        },
      ],
      faq: [
        {
          q: 'Can I send a contribution card before the invitation?',
          a: 'Yes. You choose to send contribution cards on their own. Later you can change the same guest’s card to an invitation and send that.',
        },
        {
          q: 'What does a contribution card say?',
          a: 'After greeting the guest by name, it says: “We invite you to contribute to the wedding of Asha & Juma. Your contribution, small or large, helps us make this day possible. Thank you for being with us.”',
        },
        {
          q: 'Will other guests see how much I contributed?',
          a: 'No. Each guest sees only their own pledge and payments. The full list is visible to the host and authorised committee members.',
        },
        {
          q: 'Can I print a contribution card?',
          a: 'The printable PDF has invitation cards only. A contribution card is sent to the guest’s phone by WhatsApp or SMS.',
        },
      ],
    },
  },
  {
    slug: 'michango-ya-harusi',
    slugEn: 'wedding-contributions',
    group: 'product',
    schema: 'WebPage',
    updated: '2026-12-20',
    related: [
      'kadi-ya-mchango',
      'kadi-ya-harusi-mtandaoni',
      'lango-la-harusi-qr',
      'kadi-ya-send-off',
      'usalama-wa-kadi-za-mtandaoni',
    ],
    sw: {
      nav: 'Michango ya harusi',
      title: 'Michango ya Harusi: Fuatilia Ahadi na Malipo | Kadi Sasa',
      description:
        'Fuatilia ahadi na malipo ya michango ya harusi Tanzania. Wageni wanalipa moja kwa moja kwa M-Pesa, Mixx, Airtel au HaloPesa bila makato.',
      h1: 'Michango ya harusi: jinsi ya kufuatilia ahadi na malipo',
      answer:
        'Ili kufuatilia michango ya harusi bila mabishano, weka ahadi ya kila mgeni kwenye daftari la kidijitali, pokee malipo moja kwa moja kupitia M-Pesa, Mixx by Yas, Airtel Money au HaloPesa kwa 0% makato, na utumie vikumbusho vya SMS kwa salio. Mweka hazina anapata ripoti ya kusoma kwenye kikao kwa sekunde. Anza bure na kadi 5.',
      sections: [
        {
          id: 'tatizo',
          h2: 'Kwa nini kufuatilia michango kwenye daftari au kundi la WhatsApp kunaleta shida?',
          blocks: [
            {
              t: 'p',
              text: 'Kamati nyingi za harusi bado huandika ahadi za michango kwenye madaftari au kuzitafuta katikati ya mazungumzo marefu kwenye kundi la WhatsApp. Ahadi zingine hupotea, mweka hazina hushindwa kujua salio halisi la kila mgeni haraka, na baadhi ya wachangiaji hukosa vikumbusho vya heshima kabla ya tarehe ya kufunga bajeti.',
            },
            {
              t: 'p',
              text: 'Pia, kuchanganya malipo ya michango kwenye simu binafsi bila rekodi ya pamoja huleta maswali wakati wa kikao cha kamati. Kadi Sasa inampa kila mgeni mstari wake wa ahadi, kilicholipwa na salio linalobaki, huku fedha zikienda moja kwa moja kwa wenye sherehe.',
            },
          ],
        },
        {
          id: 'inavyofanya',
          h2: 'Jinsi ya kufuatilia ahadi na malipo ya michango hatua kwa hatua?',
          blocks: [
            {
              t: 'ol',
              items: [
                'Weka lengo la bajeti ya michango ya sherehe kwenye mipangilio ya tukio lako la Kadi Sasa.',
                'Weka namba au akaunti ya wenye sherehe ya kupokelea malipo (M-Pesa, Lipa Namba, Mixx by Yas, Airtel Money, HaloPesa au benki).',
                'Rekodi ahadi ya kila mgeni (kiasi na maelezo) kwenye wasifu wake.',
                'Mgeni anapofungua kadi yake ya michango anaona ahadi yake, salio na namba sahihi za kamati za kulipia.',
                'Mgeni analipa moja kwa moja kwa wenye sherehe; mweka hazina anarekodi malipo na salio linashuka mara moja (taslimu na benki zinarekodiwa vilevile).',
                'Tuma vikumbusho vya SMS kwa heshima kwa waliobaki na salio na pakua ripoti ya CSV kabla ya kikao.',
              ],
            },
            {
              t: 'p',
              text: 'Kadi za michango hutumwa kama kadi ya ahadi na malipo peke yake, bila kuweka shinikizo kwenye kadi ya mwaliko wa sherehe. Kwa chaguo-msingi, kila mgeni anapata kadi ya mwaliko bila kuhitajika kuchangia kwanza.',
            },
            {
              t: 'links',
              items: [
                {
                  slug: 'kadi-ya-mchango',
                  label: 'Kadi ya mchango',
                  text: 'tazama mifano na jinsi ya kuituma.',
                },
              ],
            },
          ],
        },
        {
          id: 'kamati',
          h2: 'Mweka hazina na kamati wanaona nini kwenye ripoti?',
          blocks: [
            {
              t: 'ul',
              items: [
                'Jumla ya lengo la michango dhidi ya ahadi zilizorekodiwa na kiasi kilichokwishalipwa.',
                'Salio la kila mgeni mmoja mmoja, na orodha ya waliomaliza au wenye salio.',
                'Kumbukumbu ya ukaguzi (audit log) kwa kila badiliko la ahadi au malipo ili kuongeza uaminifu.',
                'Ripoti ya CSV ya kusoma kwenye kikao cha kamati au kuhifadhi kwenye kumbukumbu za familia.',
                'Usiri kamili: kumbukumbu zimesimbwa kwa usimbaji fiche na walinda lango wa mlangoni hawaoni taarifa za pesa.',
              ],
            },
          ],
        },
        {
          id: 'bila-shinikizo',
          h2: 'Je, Kadi Sasa inachukua asilimia au PIN ya malipo?',
          blocks: [
            {
              t: 'p',
              text: 'Hapana. Kadi Sasa haishiki pesa za michango wala haichukui asilimia yoyote (0% makato). Malipo yanafanyika moja kwa moja kati ya mgeni na wenye sherehe kwenye mitandao ya Tanzania (M-Pesa, Mixx by Yas, Airtel Money, HaloPesa) au taslimu. Hatuombi kamwe PIN wala nenosiri la simu.',
            },
            {
              t: 'p',
              text: 'Bei ya jukwaa iko wazi kwenye ukurasa wa bei (/bei): unaanza bure na kadi 5, kisha TZS 1,500 (1–99), TZS 1,200 (100–499), na TZS 1,000 (500+). Tazama pia ukurasa wa kadi ya harusi (/kadi-ya-harusi-mtandaoni) na mwongozo wa usalama (/usalama-wa-kadi-za-mtandaoni).',
            },
            {
              t: 'note',
              text: 'Jaribu daftari la michango na kadi zako 5 za kwanza bure leo — panga ahadi na ripoti ya mweka hazina bila daftari la karatasi.',
            },
          ],
        },
      ],
      faq: [
        {
          q: 'Michango inalipwa kupitia mitandao ipi Tanzania?',
          a: 'Wageni wanalipa moja kwa moja kwa wenye sherehe kupitia M-Pesa, Mixx by Yas, Airtel Money, HaloPesa, benki au taslimu. Kamati inarekodi kila malipo dhidi ya ahadi.',
        },
        {
          q: 'Je, Kadi Sasa inakata asilimia yoyote kwenye michango?',
          a: 'Hapana. Kadi Sasa inachukua 0% ya michango na haishiki fedha za wageni. Kiasi chote kinaenda moja kwa moja kwa wenye sherehe.',
        },
        {
          q: 'Nani anaweza kuona kiasi ambacho mgeni ameahidi au kulipa?',
          a: 'Mwenyeji na wanakamati walioidhinishwa tu. Walinzi wa langoni na wageni wengine hawaoni ahadi za watu wengine.',
        },
        {
          q: 'Mgeni anaweza kupata kikumbusho cha ahadi yake kwa SMS?',
          a: 'Ndiyo. Kamati inaweza kutuma vikumbusho vya SMS vyenye kiasi cha salio lake kwa heshima kabla ya siku ya kufunga hesabu.',
        },
        {
          q: 'Michango inaweza kutumika kwa send-off, kitchen party au harambee ya kanisa?',
          a: 'Ndiyo. Kipengele cha michango kinaweza kuwashwa au kuzimwa kwenye tukio lolote unalounda.',
        },
      ],
    },
    en: {
      nav: 'Wedding contributions',
      title: 'Wedding Contributions (Michango): Track Pledges | Kadi Sasa',
      description:
        'How to track wedding pledges and payments in Tanzania. Guests pay hosts directly via M-Pesa, Mixx by Yas, Airtel Money or HaloPesa with 0% commission.',
      h1: 'Wedding contributions (michango): how to track pledges and payments',
      answer:
        'To track wedding michango without disputes, record each guest’s pledge in a shared ledger, let guests pay hosts directly via M-Pesa, Mixx by Yas, Airtel Money or HaloPesa with 0% cut, and send polite SMS balance reminders. The treasurer gets a meeting-ready report in seconds. Start free with 5 cards.',
      sections: [
        {
          id: 'tatizo',
          h2: 'Why do notebooks and WhatsApp groups cause trouble for michango?',
          blocks: [
            {
              t: 'p',
              text: 'Many committees track pledges in paper notebooks or search through long WhatsApp threads. Pledges get missed, the treasurer struggles to pull an exact balance per guest before meetings, and contributors rarely receive timely, polite reminders.',
            },
            {
              t: 'p',
              text: 'Collecting funds on a personal phone without a shared audit trail also creates avoidable tension. Kadi Sasa gives every guest a clear pledge, paid amount and remaining balance while money goes straight to the hosts.',
            },
          ],
        },
        {
          id: 'inavyofanya',
          h2: 'How do you track pledges and payments step by step?',
          blocks: [
            {
              t: 'ol',
              items: [
                'Set your contribution target in your Kadi Sasa event settings.',
                'Add the hosts’ own receiving numbers or accounts (M-Pesa, Lipa Namba, Mixx by Yas, Airtel Money, HaloPesa or bank).',
                'Record each guest’s pledge amount and optional note on their profile.',
                'When the guest opens their contribution card, they see their pledge, balance and the committee’s verified payment numbers.',
                'The guest pays the hosts directly; the treasurer logs each payment (including cash or bank) and the balance updates at once.',
                'Send polite SMS pledge reminders to remaining balances and export a CSV report for committee meetings.',
              ],
            },
            {
              t: 'p',
              text: 'Contribution cards stay separate from invitation cards so no guest feels pressured to contribute simply to receive an invite.',
            },
            {
              t: 'links',
              items: [
                {
                  slug: 'kadi-ya-mchango',
                  label: 'Contribution cards',
                  text: 'see samples and how to send them.',
                },
              ],
            },
          ],
        },
        {
          id: 'kamati',
          h2: 'What do the treasurer and committee see in reports?',
          blocks: [
            {
              t: 'ul',
              items: [
                'Event target versus total pledged and total collected.',
                'Individual balances per guest, filtered by paid, partial or unpaid.',
                'An audit log recording every pledge or payment update for accountability.',
                'A downloadable CSV report ready to read out at committee meetings.',
                'Full privacy: contribution amounts are encrypted and gate ushers never see financial figures.',
              ],
            },
          ],
        },
        {
          id: 'bila-shinikizo',
          h2: 'Does Kadi Sasa take a commission or ask for payment PINs?',
          blocks: [
            {
              t: 'p',
              text: 'No. Kadi Sasa never holds contribution funds and takes 0% commission. Guests pay hosts directly via M-Pesa, Mixx by Yas, Airtel Money, HaloPesa, bank or cash, and we never ask for a PIN or password.',
            },
            {
              t: 'p',
              text: 'Platform pricing is listed openly on /bei: start free with 5 cards, then TZS 1,500 (1–99), TZS 1,200 (100–499) and TZS 1,000 (500+). See our online wedding card service (/online-wedding-invitation) and safety guide (/security-of-online-invitations).',
            },
            {
              t: 'note',
              text: 'Try the michango ledger with your first 5 free cards today and replace messy notebooks before your next committee meeting.',
            },
          ],
        },
      ],
      faq: [
        {
          q: 'Which payment methods can guests use in Tanzania?',
          a: 'Guests pay hosts directly via M-Pesa, Mixx by Yas, Airtel Money, HaloPesa, bank transfer or cash, and the committee logs each payment against the pledge.',
        },
        {
          q: 'Does Kadi Sasa take any percentage of michango?',
          a: 'No. Kadi Sasa takes 0% commission and never holds contribution money. Every shilling goes straight to the hosts.',
        },
        {
          q: 'Who can see how much each guest pledged or paid?',
          a: 'Only the host and authorised committee members. Gate ushers and other guests cannot see anyone else’s pledges.',
        },
        {
          q: 'Can guests receive polite SMS pledge reminders?',
          a: 'Yes. The committee can send SMS reminders showing the remaining balance before the closing date.',
        },
        {
          q: 'Can michango tracking be used for send-offs, kitchen parties or church drives?',
          a: 'Yes. Contributions can be switched on or off for any event you create.',
        },
      ],
    },
  },
  {
    slug: 'kadi-ya-send-off',
    slugEn: 'send-off-invitation',
    group: 'product',
    schema: 'WebPage',
    published: UPDATED,
    updated: '2026-12-20',
    related: [
      'kadi-ya-mchango',
      'kadi-za-kidijitali-tanzania',
      'kadi-ya-uchumba',
      'maneno-ya-kadi-ya-harusi',
      'michango-ya-harusi',
      'kadi-ya-harusi-mtandaoni',
      'usalama-wa-kadi-za-mtandaoni',
    ],
    sw: {
      nav: 'Kadi ya send-off',
      title: 'Kadi ya Mwaliko wa Send-off: Mifano na Bei | Kadi Sasa',
      description:
        'Tazama mifano ya kadi za send-off, chagua muundo na umtumie kila mgeni kadi ya mwaliko wa send-off yenye jina lake kwa WhatsApp, SMS au karatasi.',
      h1: 'Kadi ya mwaliko wa send-off yenye jina la kila mgeni',
      answer:
        'Tengeneza kadi ya mwaliko wa send-off mtandaoni na Kadi Sasa. Unachagua muundo, unaandika jina, tarehe na ukumbi, kisha kila mgeni anapata kadi yenye jina lake kwa WhatsApp, SMS au karatasi. Unafuatilia majibu na michango, na unaingiza wageni langoni kwa QR au namba.',
      sections: [
        {
          id: 'mifano',
          h2: 'Mifano ya kadi za send-off',
          blocks: [
            {
              t: 'p',
              text: 'Hizi ni kadi halisi zinazotengenezwa na Kadi Sasa, kwa majina ya mfano. Unachagua muundo na rangi, kisha kila mgeni anapata kadi ya send-off yenye jina lake.',
            },
            {
              t: 'cards',
              items: [
                {
                  label: 'Kadi ya mwaliko wa send-off kutoka kwa familia',
                  hosts: 'Neema',
                  eventKind: 'send-off',
                  dateISO: '2027-03-06T15:00:00Z',
                  venue: 'Mlimani Hall, Dar es Salaam',
                  guest: 'Bakari Hassan',
                  template: 'family-invite',
                  theme: 'rose-sage',
                  sender: 'Familia ya Bw. na Bi. Mushi',
                },
                {
                  label: 'Kadi ya send-off yenye maua ya kona',
                  hosts: 'Rehema',
                  eventKind: 'send-off',
                  dateISO: '2027-03-20T14:00:00Z',
                  venue: 'Njiro Gardens, Arusha',
                  guest: 'Amina Juma',
                  template: 'floral-corner',
                  theme: 'terracotta',
                  message: 'Karibu tumuage binti yetu Rehema kabla ya harusi yake.',
                },
                {
                  label: 'Kadi ya send-off yenye tao la maua ya porini',
                  hosts: 'Grace',
                  eventKind: 'send-off',
                  dateISO: '2027-04-10T14:00:00Z',
                  venue: 'Isamilo Hall, Mwanza',
                  guest: 'Joseph Mushi',
                  template: 'wildflower-arch',
                  theme: 'emerald-gold',
                  message: 'Karibu tumuage binti yetu Grace kabla ya harusi yake.',
                },
              ],
            },
          ],
        },
        {
          id: 'send-off',
          h2: 'Send-off ni nini?',
          blocks: [
            {
              t: 'p',
              text: 'Ni sherehe ya kumuaga bibi harusi mtarajiwa. Mara nyingi hufanyika kabla ya harusi na huandaliwa na familia yake. Wageni ni ndugu, jamaa na marafiki wa familia hiyo.',
            },
          ],
        },
        {
          id: 'nini-kinafaa',
          h2: 'Kwa nini kadi ya mtandaoni inafaa send-off',
          blocks: [
            {
              t: 'ul',
              items: [
                'Familia kubwa: unajua nani amejibu bila kupiga simu kila mtu.',
                'Wageni wa mikoani na nje ya nchi wanapata kiungo na ramani mara moja.',
                'Wazee wanapata kadi ya karatasi yenye QR na namba ileile.',
                'Michango ya send-off inaweza kufuatiliwa kwa jina la kila mchangiaji.',
                'Langoni, kamati ya familia inaingiza wageni kwa haraka bila orodha ya karatasi.',
              ],
            },
            {
              t: 'links',
              items: [
                {
                  slug: 'kadi-ya-mchango',
                  label: 'Kadi ya mchango wa send-off',
                  text: 'tazama mfano na jinsi ya kuomba mchango kabla ya mwaliko.',
                },
              ],
            },
          ],
        },
        {
          id: 'aina',
          h2: 'Andika aina ya mwaliko wako mwenyewe',
          blocks: [
            {
              t: 'p',
              text: 'Unapounda tukio, unaandika aina ya mwaliko (kwa mfano “Send-off”) badala ya kuchagua kutoka orodha ndefu. Jina hilo linatumika kwenye kadi, SMS na kichwa cha ukurasa. Jina la pili ni la hiari, kwa hiyo mwenyeji mmoja anatosha.',
            },
          ],
        },
        {
          id: 'hatua',
          h2: 'Hatua za kutuma kadi ya send-off',
          blocks: [
            {
              t: 'ol',
              items: [
                'Unda tukio na uandike “Send-off” kama aina ya mwaliko.',
                'Ingiza wageni na uchague njia ya kutuma kwa kila kundi.',
                'Washa michango kama unataka kupokea ahadi.',
                'Tuma, kisha fuatilia majibu kwenye dashibodi.',
              ],
            },
          ],
        },
        {
          id: 'gharama',
          h2: 'Kadi za send-off zinagharimu kiasi gani?',
          blocks: [
            {
              t: 'p',
              text: 'Kila tukio linaanza na kadi 5 bure. Baada ya hapo unalipa kwa kadi, na bei inashuka ukinunua kadi nyingi.',
            },
            { t: 'pricing' },
          ],
        },
      ],
      faq: [
        {
          q: 'Je, ninaweza kutumia kwa send-off na harusi zote mbili?',
          a: 'Ndiyo. Unaunda tukio tofauti kwa kila sherehe, kila moja na orodha yake na kadi zake.',
        },
        {
          q: 'Kitchen party inafaa?',
          a: 'Ndiyo. Andika “Kitchen party” kama aina ya mwaliko. Mfumo hauzuii aina yoyote ya sherehe ya faragha.',
        },
      ],
    },
    en: {
      nav: 'Send-off invitations',
      title: 'Send-off Invitation Cards: Samples and Prices | Kadi Sasa',
      description:
        'See send-off card samples, choose a design and send every guest a send-off invitation card with their own name by WhatsApp, SMS or paper. 5 free cards.',
      h1: 'Send-off invitation cards with each guest’s name',
      answer:
        'Make a send-off invitation card online with Kadi Sasa. You choose a design, write the name, date and venue, and every guest gets a card with their own name by WhatsApp, SMS or paper. You track replies and contributions, and admit guests at the gate by QR or number.',
      sections: [
        {
          id: 'samples',
          h2: 'Send-off card samples',
          blocks: [
            {
              t: 'p',
              text: 'These are real cards made by Kadi Sasa, with sample names. You choose a design and colours, then every guest gets a send-off card with their own name.',
            },
            {
              t: 'cards',
              items: [
                {
                  label: 'Send-off invitation card from the family',
                  hosts: 'Neema',
                  eventKind: 'send-off',
                  dateISO: '2027-03-06T15:00:00Z',
                  venue: 'Mlimani Hall, Dar es Salaam',
                  guest: 'Bakari Hassan',
                  template: 'family-invite',
                  theme: 'rose-sage',
                  sender: 'The family of Mr and Mrs Mushi',
                },
                {
                  label: 'Send-off card with floral corners',
                  hosts: 'Rehema',
                  eventKind: 'send-off',
                  dateISO: '2027-03-20T14:00:00Z',
                  venue: 'Njiro Gardens, Arusha',
                  guest: 'Amina Juma',
                  template: 'floral-corner',
                  theme: 'terracotta',
                  message: 'Join us to bid our daughter Rehema farewell before her wedding.',
                },
                {
                  label: 'Send-off card with a wildflower arch',
                  hosts: 'Grace',
                  eventKind: 'send-off',
                  dateISO: '2027-04-10T14:00:00Z',
                  venue: 'Isamilo Hall, Mwanza',
                  guest: 'Joseph Mushi',
                  template: 'wildflower-arch',
                  theme: 'emerald-gold',
                  message: 'Join us to bid our daughter Grace farewell before her wedding.',
                },
              ],
            },
          ],
        },
        {
          id: 'what',
          h2: 'What is a send-off?',
          blocks: [
            {
              t: 'p',
              text: 'It is a celebration to see off the bride-to-be. It usually takes place before the wedding and is hosted by her family. Guests are relatives and friends of that family.',
            },
          ],
        },
        {
          id: 'why',
          h2: 'Why an online card suits a send-off',
          blocks: [
            {
              t: 'ul',
              items: [
                'Big families: you know who replied without phoning everyone.',
                'Guests upcountry and abroad get the link and map at once.',
                'Elders get a paper card with the same QR and number.',
                'Send-off contributions can be tracked by each contributor’s name.',
                'At the door the family committee admits guests quickly, with no paper list.',
              ],
            },
            {
              t: 'links',
              items: [
                {
                  slug: 'kadi-ya-mchango',
                  label: 'Send-off contribution card',
                  text: 'see a sample and how to ask for contributions before inviting.',
                },
              ],
            },
          ],
        },
        {
          id: 'kind',
          h2: 'Write your own kind of invitation',
          blocks: [
            {
              t: 'p',
              text: 'When you create the event you type the kind of invitation (for example “Send-off”) instead of picking from a long list. That name appears on the card, in SMS and in the page title. The second name is optional, so a single host is fine.',
            },
          ],
        },
        {
          id: 'steps',
          h2: 'Steps to send a send-off card',
          blocks: [
            {
              t: 'ol',
              items: [
                'Create the event and write “Send-off” as the kind of invitation.',
                'Add guests and choose how to send to each group.',
                'Switch on contributions if you want to receive pledges.',
                'Send, then follow replies on the dashboard.',
              ],
            },
          ],
        },
        {
          id: 'cost',
          h2: 'What does a send-off card cost?',
          blocks: [
            {
              t: 'p',
              text: 'Every event starts with 5 free cards. After that you pay per card, and the price drops when you buy more.',
            },
            { t: 'pricing' },
          ],
        },
      ],
      faq: [
        {
          q: 'Can I use it for both the send-off and the wedding?',
          a: 'Yes. Create a separate event for each celebration, each with its own list and cards.',
        },
        {
          q: 'What about a kitchen party?',
          a: 'Yes. Write “Kitchen party” as the kind of invitation. The system does not restrict private celebrations.',
        },
      ],
    },
  },
  {
    slug: 'kadi-ya-uchumba',
    slugEn: 'engagement-invitation',
    group: 'product',
    schema: 'WebPage',
    updated: UPDATED,
    related: [
      'kadi-ya-send-off',
      'maneno-ya-kadi-ya-harusi',
      'kadi-ya-harusi-mtandaoni',
      'michango-ya-harusi',
      'usalama-wa-kadi-za-mtandaoni',
    ],
    sw: {
      nav: 'Kadi ya uchumba',
      title: 'Kadi ya Uchumba na Engagement Party Mtandaoni | Kadi Sasa',
      description:
        'Tuma mwaliko wa uchumba au engagement party kwa kila mgeni. Fuatilia majibu, ahadi za michango na uingiaji wa wageni kwa QR au namba.',
      h1: 'Kadi ya uchumba na engagement party',
      answer:
        'Kadi Sasa inafaa uchumba na engagement party kama inavyofaa harusi. Unaandika aina ya mwaliko wako, kila mgeni anapata kadi yake kwa WhatsApp, SMS au karatasi, na unaona majibu, michango na waliofika.',
      sections: [
        {
          id: 'uchumba',
          h2: 'Kadi ya uchumba inapaswa kuwa na nini?',
          blocks: [
            {
              t: 'ul',
              items: [
                'Majina ya wanaouchumbiana na familia zinazohusika.',
                'Tarehe, saa na mahali, pamoja na ramani.',
                'Mavazi yanayopendekezwa, kama yapo.',
                'Namba ya kamati ya kuthibitisha na kuuliza.',
                'Njia ya kuchangia, kama familia inapokea michango.',
              ],
            },
          ],
        },
        {
          id: 'faida',
          h2: 'Faida za kutumia Kadi Sasa kwa uchumba',
          blocks: [
            {
              t: 'ul',
              items: [
                'QR ya kila mgeni inaingiza mara moja tu; ikiskaniwa mara ya pili kamati inaona nani aliingia na saa ngapi.',
                'Idadi ya wageni waliothibitisha inajulikana mapema kwa ajili ya chakula na viti.',
                'Orodha ileile inaweza kutumika baadaye kwa harusi kwa kuunda tukio jipya.',
              ],
            },
          ],
        },
        {
          id: 'mfano',
          h2: 'Mfano wa maneno ya mwaliko wa uchumba',
          blocks: [
            {
              t: 'note',
              text: 'Familia ya [jina] ina furaha kukualika kwenye sherehe ya uchumba wa [jina] na [jina]. Tarehe: [tarehe]. Saa: [saa]. Mahali: [mahali]. Tafadhali thibitisha kuhudhuria kupitia kadi hii.',
            },
            { t: 'p', text: 'Maneno zaidi ya kuandika yako kwenye ukurasa wa maneno ya kadi.' },
          ],
        },
      ],
      faq: [
        {
          q: 'Je, nikichagua “Uchumba” kadi itabadilika?',
          a: 'Aina uliyoandika inaonekana kwenye kadi, SMS na kichwa cha ukurasa. Mpangilio wa kadi unabaki ule ule.',
        },
        { q: 'Naweza kuondoa jina la pili?', a: 'Ndiyo. Jina la pili ni la hiari.' },
      ],
    },
    en: {
      nav: 'Engagement invitations',
      title: 'Engagement Party Invitation Cards Online | Kadi Sasa',
      description:
        'Send an engagement (uchumba) invitation to every guest. Track replies, pledges and arrivals, and admit guests with a QR or number.',
      h1: 'Engagement (uchumba) invitations',
      answer:
        'Kadi Sasa suits an engagement party as it does a wedding. You write the kind of invitation you want, every guest gets their own card by WhatsApp, SMS or paper, and you see replies, contributions and arrivals.',
      sections: [
        {
          id: 'content',
          h2: 'What should an engagement card include?',
          blocks: [
            {
              t: 'ul',
              items: [
                'The names of the couple and the families involved.',
                'Date, time and place, with a map.',
                'Suggested dress, if any.',
                'A committee number to confirm and ask questions.',
                'A way to contribute, if the family receives contributions.',
              ],
            },
          ],
        },
        {
          id: 'benefits',
          h2: 'Benefits of Kadi Sasa for an engagement',
          blocks: [
            {
              t: 'ul',
              items: [
                'Each guest’s QR admits once only; a second scan shows the committee who entered and when.',
                'Confirmed numbers early, for food and seating.',
                'The same list can be reused for the wedding by creating a new event.',
              ],
            },
          ],
        },
        {
          id: 'sample',
          h2: 'Sample engagement invitation wording',
          blocks: [
            {
              t: 'note',
              text: 'The family of [name] is delighted to invite you to the engagement celebration of [name] and [name]. Date: [date]. Time: [time]. Venue: [venue]. Please confirm your attendance through this card.',
            },
            { t: 'p', text: 'More wording ideas are on the invitation wording page.' },
          ],
        },
      ],
      faq: [
        {
          q: 'If I choose “Engagement” does the card change?',
          a: 'The kind you write shows on the card, in SMS and in the page title. The card layout stays the same.',
        },
        { q: 'Can I remove the second name?', a: 'Yes. The second name is optional.' },
      ],
    },
  },
];

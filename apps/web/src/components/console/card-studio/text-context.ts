import { eventKindLabel } from '@harusi/schemas';
import { cardTextVars, type CardTextContext } from '@/lib/card-image/custom-layout';
import { formatDateShort, formatTime, formatWeekday, swahiliTime } from '@/lib/format';
import type { StudioEventData } from './types';

/**
 * The words the studio canvas and its text editor show for the event: the event's own details where it
 * has them, sample wording where it does not. Dates use the same formatting as the card image, so a
 * `{date}` placeholder reads the same in the editor and on the guest's card.
 */
export function studioTextContext(event: StudioEventData, locale: 'sw' | 'en'): CardTextContext {
  const sw = locale === 'sw';
  const couple = event.partnerB ? `${event.partnerA} & ${event.partnerB}` : event.partnerA;
  const valid = Boolean(event.dateStart) && !Number.isNaN(Date.parse(event.dateStart));
  const date = valid
    ? `${formatWeekday(event.dateStart, locale)}, ${formatDateShort(event.dateStart, locale)}`
    : sw
      ? 'Jumamosi, 12 Des 2026'
      : 'Saturday, 12 Dec 2026';
  const time = valid
    ? sw
      ? `Saa ${swahiliTime(event.dateStart)}`
      : formatTime(event.dateStart, locale)
    : sw
      ? 'Saa 8:00 mchana'
      : '2:00 pm';
  // A real-looking sample name, so `{firstName}` / `{lastName}` read sensibly in the preview.
  const guestName = event.guestName || 'Amina Hassan';
  const venue = event.venueName || 'Mlimani City Hall, Dar es Salaam';
  const dress = event.dressCode || 'Vitenge / Black Tie';
  const sender = event.senderName || (sw ? 'Kamati ya Harusi' : 'The wedding committee');
  const phone = event.committeePhone || '';
  const kind = event.eventKind
    ? eventKindLabel(event.eventKind, locale)
    : sw
      ? 'Harusi'
      : 'Wedding';

  return {
    locale,
    eyebrow: event.eventKind?.toUpperCase() || (sw ? 'HARUSI YA' : 'WEDDING OF'),
    couple,
    title: sw
      ? 'Wanakualika kushiriki sherehe ya harusi yao'
      : 'Invite you to celebrate their wedding',
    message: sw
      ? 'Uwepo wako utafanya siku hii kuwa yenye furaha na baraka kubwa.'
      : 'Your presence will make this day truly special and blessed.',
    footer: sw ? 'Chakula kitafuata' : 'Reception to follow',
    guestName,
    dateLine: `${date} · ${time}`,
    venue,
    dress,
    sender,
    phone,
    vars: cardTextVars({
      guestName,
      hosts: couple,
      partnerA: event.partnerA,
      partnerB: event.partnerB,
      kind,
      date,
      time,
      venue,
      dress,
      sender,
      phone,
      code: event.shortCode || 'KH-4826',
    }),
  };
}

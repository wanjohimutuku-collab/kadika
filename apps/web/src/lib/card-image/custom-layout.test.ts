import { describe, expect, it } from 'vitest';
import type { CustomElement, CustomElementType } from '@harusi/schemas';
import { unknownCardPlaceholders } from '@harusi/schemas';
import {
  automaticText,
  cardTextVars,
  clampQrPct,
  EDITABLE_TEXT_TYPES,
  elementText,
  qrSizeOf,
  QR_DEFAULT_PCT,
  QR_SIZE,
  type CardTextContext,
} from './custom-layout';

const ctx = (locale: 'sw' | 'en', guestName = 'Mama Neema'): CardTextContext => ({
  locale,
  eyebrow: 'HARUSI YA',
  couple: 'Asha & Juma',
  title: 'Karibu',
  message: 'Uwepo wako ni muhimu.',
  footer: '',
  guestName,
  dateLine: 'Jumamosi, 12 Des 2026 · Saa 8:00 mchana',
  venue: 'Mlimani City Hall',
  dress: '',
  sender: 'Kamati ya Harusi',
  phone: '',
  vars: cardTextVars({
    guestName,
    hosts: 'Asha & Juma',
    partnerA: 'Asha',
    partnerB: 'Juma',
    kind: 'Harusi',
    date: 'Jumamosi, 12 Des 2026',
    time: 'Saa 8:00 mchana',
    venue: 'Mlimani City Hall',
    dress: '',
    sender: 'Kamati ya Harusi',
    phone: '',
    code: 'KH-1234',
  }),
});

const el = (type: CustomElementType, content?: CustomElement['content']): CustomElement => ({
  id: type,
  type,
  x: 50,
  y: 50,
  ...(content ? { content } : {}),
});

describe('guest element text', () => {
  it('prints the guest name with no "Invitation for" prefix in every locale', () => {
    expect(elementText(el('guest'), ctx('en'))).toBe('Mama Neema');
    expect(elementText(el('guest'), ctx('sw'))).toBe('Mama Neema');
  });
});

describe('studio element text with placeholders', () => {
  it('lets every text element be worded, with placeholders filled for the guest', () => {
    for (const type of EDITABLE_TEXT_TYPES) {
      expect(elementText(el(type, { sw: 'Karibu {firstName}!' }), ctx('sw'))).toBe('Karibu Mama!');
    }
  });

  it('fills every card placeholder', () => {
    const text =
      '{guest}|{firstName}|{lastName}|{hosts}|{hostA}|{hostB}|{kind}|{date}|{time}|{venue}|{sender}|{code}';
    expect(elementText(el('message', { en: text }), ctx('en'))).toBe(
      'Mama Neema|Mama|Neema|Asha & Juma|Asha|Juma|Harusi|Jumamosi, 12 Des 2026|Saa 8:00 mchana|Mlimani City Hall|Kamati ya Harusi|KH-1234',
    );
  });

  it('accepts the Swahili placeholder names', () => {
    expect(elementText(el('title', { sw: '{mgeni}, {tarehe} {ukumbi}' }), ctx('sw'))).toBe(
      'Mama Neema, Jumamosi, 12 Des 2026 Mlimani City Hall',
    );
    expect(elementText(el('title', { sw: 'Habari {jina}' }), ctx('sw'))).toBe('Habari Mama');
  });

  it('prints an unknown placeholder blank and tidies the space it leaves', () => {
    expect(elementText(el('title', { sw: 'Karibu {fistName} sana' }), ctx('sw'))).toBe(
      'Karibu sana',
    );
  });

  it('keeps the automatic text when nothing is typed', () => {
    for (const type of EDITABLE_TEXT_TYPES) {
      expect(elementText(el(type), ctx('sw'))).toBe(automaticText(type, ctx('sw')));
    }
    expect(elementText(el('names'), ctx('sw'))).toBe('Asha & Juma');
    expect(elementText(el('names', { sw: '   ' }), ctx('sw'))).toBe('Asha & Juma');
  });

  it('uses the other language when this one has no text', () => {
    expect(elementText(el('title', { sw: 'Karibu {firstName}' }), ctx('en'))).toBe('Karibu Mama');
    expect(elementText(el('title', { sw: 'Karibu', en: 'Welcome' }), ctx('en'))).toBe('Welcome');
  });

  it('skips an element whose typed text fills to nothing', () => {
    expect(elementText(el('dress', { sw: '{dress}' }), ctx('sw'))).toBe('');
  });

  it('a one-word guest name has no last name', () => {
    expect(elementText(el('guest', { sw: '{firstName}/{lastName}' }), ctx('sw', 'Zuberi'))).toBe(
      'Zuberi/',
    );
  });

  it('keeps the line breaks the organiser typed', () => {
    expect(elementText(el('message', { sw: 'Karibu\n{guest}' }), ctx('sw'))).toBe(
      'Karibu\nMama Neema',
    );
  });

  it('prints nothing for elements without words', () => {
    expect(elementText(el('qr', { sw: '{guest}' }), ctx('sw'))).toBe('');
    expect(elementText(el('divider'), ctx('sw'))).toBe('');
  });
});

describe('unknown card placeholders', () => {
  it('flags typos and message-only placeholders, once each', () => {
    expect(unknownCardPlaceholders('{fistName} {link} {fistName}')).toEqual(['fistName', 'link']);
  });

  it('accepts card placeholders and their Swahili names', () => {
    expect(unknownCardPlaceholders('{guest} {firstName} {jina} {tarehe} {code} {kadi}')).toEqual(
      [],
    );
  });
});

describe('QR element size', () => {
  it('defaults to the classic 110px QR', () => {
    expect(qrSizeOf({})).toBe(QR_SIZE);
    expect(QR_DEFAULT_PCT).toBeCloseTo(17.2, 1);
  });

  it('follows the element width (a % of the 640px card)', () => {
    expect(qrSizeOf({ width: 25 })).toBe(160);
    expect(qrSizeOf({ width: 50 })).toBe(320);
  });

  it('stays scannable and inside the card', () => {
    expect(qrSizeOf({ width: 2 })).toBe(64);
    expect(qrSizeOf({ width: 100 })).toBe(384);
    expect(clampQrPct(33.333)).toBe(33.3);
  });
});

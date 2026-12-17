import { describe, expect, it } from 'vitest';
import { dressColors } from './dress-colors';

describe('dressColors', () => {
  it('reads Swahili and English colour names in the written order', () => {
    expect(dressColors('Dhahabu na nyeusi')).toEqual(['#C9A13B', '#161616']);
    expect(dressColors('Emerald & Gold')).toEqual(['#0F6B4F', '#C9A13B']);
  });

  it('prefers the longer name and matches whole words only', () => {
    expect(dressColors('Royal blue, white')).toEqual(['#2746B0', '#FFFFFF']);
    expect(dressColors('Tailored suits')).toEqual([]);
  });

  it('is empty without a colour and stops at five', () => {
    expect(dressColors('Smart formal')).toEqual([]);
    expect(dressColors('red blue green yellow gold silver')).toHaveLength(5);
  });
});

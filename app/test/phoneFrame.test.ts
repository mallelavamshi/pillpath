import { describe, expect, it } from 'vitest';
import { PHONE_H, phoneScale, shouldFrame } from '../src/shell/PhoneFrame';

const base = { native: false, isTop: true, width: 1440, search: '' };

describe('shouldFrame', () => {
  it('frames the app on a wide browser window', () => expect(shouldFrame(base)).toBe(true));
  it('never frames a phone browser, the Android app, or the app inside the frame', () => {
    expect(shouldFrame({ ...base, width: 390 })).toBe(false);
    expect(shouldFrame({ ...base, native: true })).toBe(false);
    expect(shouldFrame({ ...base, isTop: false })).toBe(false);
  });
  it('?frame=0 opens the full-width app', () => expect(shouldFrame({ ...base, search: '?frame=0' })).toBe(false));
});

describe('phoneScale', () => {
  it('shrinks the phone to fit a short window but never grows it', () => {
    expect(phoneScale(700)).toBeLessThan(1);
    expect(phoneScale(PHONE_H * 3)).toBe(1);
  });
});

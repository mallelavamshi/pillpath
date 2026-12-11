import { describe, expect, it } from 'vitest';
import { PHONE_H, moreBelow, phoneScale, shouldFrame, twoColumns } from '../src/shell/PhoneFrame';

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

describe('moreBelow', () => {
  it('shows the scroll hint while part of the guide is hidden below', () => {
    expect(moreBelow({ scrollTop: 0, clientHeight: 700, scrollHeight: 1100 })).toBe(true);
    expect(moreBelow({ scrollTop: 300, clientHeight: 700, scrollHeight: 1100 })).toBe(true);
  });
  it('hides it at the bottom, and when everything fits', () => {
    expect(moreBelow({ scrollTop: 400, clientHeight: 700, scrollHeight: 1100 })).toBe(false);
    expect(moreBelow({ scrollTop: 0, clientHeight: 900, scrollHeight: 900 })).toBe(false);
  });
});

describe('twoColumns', () => {
  it('puts the guide on both sides of the phone when there is room', () => {
    expect(twoColumns(1920, 1080)).toBe(true);
    expect(twoColumns(1366, 768)).toBe(true);
    expect(twoColumns(1280, 720)).toBe(true);
  });
  it('keeps one column when the window is narrow or tall enough to grow the phone', () => {
    expect(twoColumns(1100, 900)).toBe(false);
    expect(twoColumns(1280, 1024)).toBe(false);
  });
});

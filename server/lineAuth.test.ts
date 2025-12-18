import { describe, it, expect } from 'vitest';
import { ENV } from './_core/env';

describe('LINE Login Credentials', () => {
  it('should have LINE_LOGIN_CHANNEL_ID set', () => {
    expect(ENV.lineLoginChannelId).toBeTruthy();
    expect(ENV.lineLoginChannelId).toBe('2008709909');
  });

  it('should have LINE_LOGIN_CHANNEL_SECRET set', () => {
    expect(ENV.lineLoginChannelSecret).toBeTruthy();
    expect(ENV.lineLoginChannelSecret).toBe('c8fdb9b97f03abfed8a85c2676eca56d');
  });
});

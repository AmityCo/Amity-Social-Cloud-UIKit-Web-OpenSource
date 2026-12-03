import { buildICS } from '~/v4/social/utils/downloadICS';

const NOW = new Date('2026-12-01T09:30:00.000Z');

const makeEvent = (overrides: Partial<Amity.Event> = {}) =>
  ({
    eventId: 'event-123',
    title: 'Tech Night',
    description: 'An evening of talks.',
    location: 'Bangkok',
    startTime: '2026-12-10T18:00:00.000Z',
    endTime: '2026-12-10T20:00:00.000Z',
    ...overrides,
  }) as Amity.Event;

const unfold = (ics: string) => ics.replace(/\r\n /g, '');

const propertyLines = (ics: string) => unfold(ics).split('\r\n').filter(Boolean);

const property = (ics: string, name: string) =>
  propertyLines(ics).find((line) => line.startsWith(`${name}:`));

describe('buildICS', () => {
  it('writes a complete calendar with CRLF line endings', () => {
    const ics = buildICS(makeEvent(), NOW);

    expect(ics.endsWith('\r\n')).toBe(true);
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/\n/);
    expect(propertyLines(ics)).toEqual([
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//social.plus//UIKit Web//EN',
      'BEGIN:VEVENT',
      'UID:event-123@social.plus',
      'DTSTAMP:20261201T093000Z',
      'DTSTART:20261210T180000Z',
      'DTEND:20261210T200000Z',
      'SUMMARY:Tech Night',
      'DESCRIPTION:An evening of talks.',
      'LOCATION:Bangkok',
      'END:VEVENT',
      'END:VCALENDAR',
    ]);
  });

  it('keeps a multi-line description inside one property', () => {
    const ics = buildICS(
      makeEvent({ description: 'Join us for an evening of talks.\nBring a friend!' }),
      NOW,
    );

    expect(property(ics, 'DESCRIPTION')).toBe(
      'DESCRIPTION:Join us for an evening of talks.\\nBring a friend!',
    );
    expect(propertyLines(ics).every((line) => /^[A-Z-]+[:;]/.test(line))).toBe(true);
  });

  it('escapes commas, semicolons and backslashes', () => {
    const ics = buildICS(makeEvent({ title: 'Q&A, part 1; C:\\talks' }), NOW);

    expect(property(ics, 'SUMMARY')).toBe('SUMMARY:Q&A\\, part 1\\; C:\\\\talks');
  });

  it.each([undefined, ''])('omits a location of %p instead of writing it', (location) => {
    const ics = buildICS(makeEvent({ location }), NOW);

    expect(ics).not.toContain('LOCATION');
    expect(ics).not.toContain('undefined');
  });

  it('omits an empty description', () => {
    const ics = buildICS(makeEvent({ description: '' }), NOW);

    expect(ics).not.toContain('DESCRIPTION');
  });

  it('folds long lines at 75 octets without splitting characters', () => {
    const description = 'สวัสดี '.repeat(40);
    const ics = buildICS(makeEvent({ description }), NOW);

    ics
      .split('\r\n')
      .filter(Boolean)
      .forEach((line) => {
        expect(Buffer.byteLength(line, 'utf8')).toBeLessThanOrEqual(75);
      });
    expect(property(ics, 'DESCRIPTION')).toBe(`DESCRIPTION:${description}`);
  });
});

const MAX_LINE_OCTETS = 75;

const toICSDate = (value: string | Date) =>
  new Date(value)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');

const escapeICSText = (value: string) =>
  value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');

const utf8Length = (char: string) => {
  const codePoint = char.codePointAt(0) ?? 0;
  if (codePoint < 0x80) return 1;
  if (codePoint < 0x800) return 2;
  if (codePoint < 0x10000) return 3;
  return 4;
};

const foldLine = (line: string) => {
  const segments: string[] = [];
  let current = '';
  let octets = 0;

  for (const char of line) {
    const size = utf8Length(char);
    const limit = segments.length === 0 ? MAX_LINE_OCTETS : MAX_LINE_OCTETS - 1;
    if (octets + size > limit) {
      segments.push(current);
      current = char;
      octets = size;
    } else {
      current += char;
      octets += size;
    }
  }
  segments.push(current);

  return segments.join('\r\n ');
};

const textProperty = (name: string, value?: string | null) =>
  value ? `${name}:${escapeICSText(value)}` : null;

export function buildICS(event: Amity.Event, now: Date = new Date()): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//social.plus//UIKit Web//EN',
    'BEGIN:VEVENT',
    `UID:${event.eventId}@social.plus`,
    `DTSTAMP:${toICSDate(now)}`,
    `DTSTART:${toICSDate(event.startTime)}`,
    `DTEND:${toICSDate(event.endTime)}`,
    textProperty('SUMMARY', event.title),
    textProperty('DESCRIPTION', event.description),
    textProperty('LOCATION', event.location),
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter((line): line is string => line !== null);

  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}

export function downloadICS(event: Amity.Event): void {
  const ics = buildICS(event);

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = window.URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `${event.title}.ics`;
  link.click();

  setTimeout(() => {
    window.URL.revokeObjectURL(url);
  }, 1000);
}

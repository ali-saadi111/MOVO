import { Linking, Platform } from 'react-native';

type CalendarEvent = { title: string; startsAt: string; endsAt: string; where?: string };

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '');
const escape = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');

/** Hands an event to the person's calendar: a calendar file on the web, a filled-in new event on a phone. */
export async function addToCalendar(e: CalendarEvent) {
  if (Platform.OS === 'web') {
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Movo//EN', 'BEGIN:VEVENT', `UID:${stamp(e.startsAt)}-${e.title.length}@movo`, `DTSTAMP:${stamp(new Date().toISOString())}`,
      `DTSTART:${stamp(e.startsAt)}`, `DTEND:${stamp(e.endsAt)}`, `SUMMARY:${escape(e.title)}`, ...(e.where ? [`LOCATION:${escape(e.where)}`] : []), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'movo.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return;
  }
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${stamp(e.startsAt)}/${stamp(e.endsAt)}`, ...(e.where ? { location: e.where } : {}) });
  await Linking.openURL(`https://calendar.google.com/calendar/render?${q.toString()}`);
}

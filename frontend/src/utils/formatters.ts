import type { Language } from '../types/common';

const LOCALE_MAP: Record<Language, string> = {
  es: 'es-CO',
  en: 'en-US',
  pt: 'pt-BR',
};

export function formatDate(dateStr: string, lang: Language = 'es'): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return lang === 'en' ? `${month}/${day}/${year}` : `${day}/${month}/${year}`;
  }
  return new Date(dateStr).toLocaleDateString(LOCALE_MAP[lang]);
}

export function formatTime(timeStr: string): string {
  if (!timeStr) return '';
  const [hourRaw, minuteRaw] = timeStr.split(':');
  const hour = Number(hourRaw);
  const minute = minuteRaw ?? '00';
  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${String(hour12).padStart(2, '0')}:${minute} ${period}`;
}

export function formatDateTime(dateTimeStr: string | null | undefined, lang: Language = 'es'): string {
  if (!dateTimeStr) return '';
  const date = new Date(dateTimeStr);
  if (Number.isNaN(date.getTime())) return dateTimeStr;
  return date.toLocaleString(LOCALE_MAP[lang], {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

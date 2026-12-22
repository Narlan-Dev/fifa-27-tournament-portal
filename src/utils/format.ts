import { LOCALE } from 'config';

export const formatMoney = (cents: number, fractionDigits = 2) =>
  `R$ ${(cents / 100).toLocaleString(LOCALE, { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits })}`;

export const formatDateTime = (timestamp: number | null) =>
  timestamp ? new Date(timestamp).toLocaleString(LOCALE, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';

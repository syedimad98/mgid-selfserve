function getLocalTimezoneOffset(): string {
  const offsetMinutes = -new Date().getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const hours = String(Math.floor(abs / 60)).padStart(2, '0');
  const mins = String(abs % 60).padStart(2, '0');
  return `${sign}${hours}:${mins}`;
}

export function toLocalIsoStart(dateStr: string): string {
  return `${dateStr}T00:00:00${getLocalTimezoneOffset()}`;
}

export function toLocalIsoEnd(dateStr: string): string {
  return `${dateStr}T23:59:59${getLocalTimezoneOffset()}`;
}

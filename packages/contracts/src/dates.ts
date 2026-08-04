const dateOnlyPattern = /^(\d{4})-(\d{2})-(\d{2})$/;
const timestampPattern =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

function validCalendarParts(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1) return false;
  const probe = new Date(0);
  probe.setUTCHours(0, 0, 0, 0);
  probe.setUTCFullYear(year, month, 0);
  return day <= probe.getUTCDate();
}

function validOffset(offset: string): boolean {
  if (offset === 'Z') return true;
  const hour = Number(offset.slice(1, 3));
  const minute = Number(offset.slice(4, 6));
  return minute <= 59 && (hour < 14 || (hour === 14 && minute === 0));
}

export function parseDeterministicDate(value: string | number): Date | undefined {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return undefined;
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? date : undefined;
  }

  const dateOnly = dateOnlyPattern.exec(value);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]);
    const day = Number(dateOnly[3]);
    if (!validCalendarParts(year, month, day)) return undefined;
    const date = new Date(0);
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCFullYear(year, month - 1, day);
    return date;
  }

  const timestamp = timestampPattern.exec(value);
  if (!timestamp) return undefined;
  const year = Number(timestamp[1]);
  const month = Number(timestamp[2]);
  const day = Number(timestamp[3]);
  const hour = Number(timestamp[4]);
  const minute = Number(timestamp[5]);
  const second = Number(timestamp[6]);
  const offset = timestamp[7]!;
  if (
    !validCalendarParts(year, month, day) ||
    hour > 23 ||
    minute > 59 ||
    second > 59 ||
    !validOffset(offset)
  ) {
    return undefined;
  }
  const milliseconds = Date.parse(value);
  return Number.isFinite(milliseconds) ? new Date(milliseconds) : undefined;
}

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;
const week = 7 * day;

const relativeFormatter = new Intl.RelativeTimeFormat("ru", {
  numeric: "auto",
  style: "long",
});

const shortDateFormatter = new Intl.DateTimeFormat("ru", {
  day: "numeric",
  month: "short",
});

export function formatRelativeTime(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const diff = date.getTime() - Date.now();
  const abs = Math.abs(diff);

  if (abs < minute) {
    return "только что";
  }

  if (abs < hour) {
    return relativeFormatter.format(Math.round(diff / minute), "minute");
  }

  if (abs < day) {
    return relativeFormatter.format(Math.round(diff / hour), "hour");
  }

  if (abs < week) {
    return relativeFormatter.format(Math.round(diff / day), "day");
  }

  return shortDateFormatter.format(date);
}

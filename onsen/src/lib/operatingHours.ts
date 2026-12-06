export function splitOperatingHours(hours: string): string[][] {
  return hours.split(/\s*[／/]\s*/u).map((line) => line.split(/(?=（)|(?<=[）、])/u));
}

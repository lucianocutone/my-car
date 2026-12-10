import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';

export const toDayjs = (v: string): Dayjs | null => (v ? dayjs(v) : null);
export const fromDayjs = (d: Dayjs | null): string =>
  d && d.isValid() ? d.format('YYYY-MM-DD') : '';

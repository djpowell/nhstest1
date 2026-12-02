import type {Dayjs} from "dayjs";
import dayjs from "dayjs";
import localizedFormat from "dayjs/plugin/localizedFormat";

dayjs.extend(localizedFormat);

interface DateFriendlyProps {
    date?: Dayjs | null
    format?: string
}

export default function DateFriendly({date, format = 'LLLL'}: DateFriendlyProps) {
    return date?.isValid() ? date.format(format) : null;
}
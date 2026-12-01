import type {Dayjs} from "dayjs";
import dayjs from "dayjs";
import localizedFormat from "dayjs/plugin/localizedFormat";

dayjs.extend(localizedFormat);

interface DateFriendlyProps {
    date?: Dayjs | null
}

export default function DateFriendly({date}: DateFriendlyProps) {
    return date?.isValid() ? date.format('LLLL') : null;
}
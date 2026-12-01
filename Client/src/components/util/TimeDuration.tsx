import type {Dayjs} from "dayjs";
import {Typography} from "@mui/material";

interface TimeDurationProps {
    startDate: Dayjs | null
    endDate: Dayjs | null
}

const formatDuration = ({startDate, endDate}: TimeDurationProps): string => {
    if (!startDate?.isValid() || !endDate?.isValid()) return '—';
    const startDateD = startDate
    const endDateD = endDate
    if (endDateD.isBefore(startDateD)) return 'Invalid duration';

    let days = endDateD.diff(startDateD, 'days');
    let dayEnd = startDateD.add(days, 'days');
    if (dayEnd.isAfter(endDateD)) {
        days -= 1;
        dayEnd = startDateD.add(days, 'days');
    }

    const hours = endDateD.diff(dayEnd, 'hours');
    const hourEnd = dayEnd.add(hours, 'hours');
    const minutes = endDateD.diff(hourEnd, 'minutes');
    const units = [
        {value: days, label: 'day'},
        {value: hours, label: 'hour'},
        {value: minutes, label: 'minute'},
    ];

    return units
        .filter(unit => unit.value > 0)
        .map(unit => `${unit.value} ${unit.label}${unit.value === 1 ? '' : 's'}`)
        .join(', ') || '0 minutes';
}

export default function TimeDuration({startDate, endDate}: TimeDurationProps) {
    return <Typography>
        {formatDuration({startDate, endDate})}
    </Typography>
}
import type {Region} from "../../api/regions.ts";
import React from "react";
import {RadioGroup, Typography} from "@mui/material";

export default function SelectLocation(props: {
    loading: boolean,
    error: string | null,
    region: {
        toString: ((radix?: number) => string) | undefined;
        toFixed: ((fractionDigits?: number) => string) | undefined;
        toExponential: ((fractionDigits?: number) => string) | undefined;
        toPrecision: ((precision?: number) => string) | undefined;
        valueOf: (() => number) | undefined;
        toLocaleString: {
            (locales?: (string | string[]), options?: Intl.NumberFormatOptions): string;
            (locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions): string
        } | undefined
    },
    onChange: (_event, value) => void,
    regions: Region[],
    callbackfn: (regionOption) => React.JSX.Element
}) {
    return <>
        {props.loading &&
            <Typography>Loading regions...</Typography>}
        {props.error &&
            <Typography color="error">{props.error}</Typography>}
        <Typography component="h2" variant="h4">Select region:</Typography>

        {!props.loading && !props.error &&
            <RadioGroup
                name="radio-buttons-group"
                value={props.region?.toString() ?? ''}
                onChange={props.onChange}
            >
                {props.regions.map(props.callbackfn)}

            </RadioGroup>

        }

    </>
}
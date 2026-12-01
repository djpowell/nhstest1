import {
    Box,
    Checkbox, FormControlLabel,
    Typography
} from "@mui/material";
import type {StructuredRequestDraft} from "../../models/spaceRequest.ts";
import RequestDetailsTable from "../RequestDetailsTable.tsx";

interface ConfirmRequestProps {
    agreementText: string,
    agreementAccepted: boolean,
    onAgreementChange: (accepted: boolean) => void,
    draft: StructuredRequestDraft
}

export default function ConfirmRequest({
                                           agreementText,
                                           agreementAccepted,
                                           onAgreementChange,
                                           draft
                                       }: ConfirmRequestProps) {
    // TODO sort the layout of this, need a checkbox too
    return <>
        <RequestDetailsTable forApproval={false} request={draft}/>

        <Box>
            <Box
                sx={{
                    maxHeight: 240,
                    overflowY: 'auto',
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 1,
                    p: 2,
                }}
            >
                {/* TODO think about formatting later */}
                <Typography variant="body2">
                    {agreementText}
                </Typography>

                <FormControlLabel
                    control={<Checkbox checked={agreementAccepted}
                                       onChange={event => onAgreementChange(event.target.checked)}/>}
                    label="I agree to the terms above"
                />

            </Box>
        </Box>
    </>
}
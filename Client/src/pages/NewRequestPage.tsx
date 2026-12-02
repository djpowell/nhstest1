import {
    Alert, Box, Button, Step, StepLabel, Stepper, Typography
} from '@mui/material'

import {useState} from "react";
import {useNavigate} from 'react-router'
import {type User} from "../api/user.ts";
import SelectDates from "../components/requestform/SelectDates.tsx";
import SelectLocation from "../components/requestform/SelectLocation.tsx";
import SelectRequirements from "../components/requestform/SelectRequirements.tsx";
import SelectAdmin from "../components/requestform/SelectAdmin.tsx";
import ConfirmRequest from "../components/requestform/ConfirmRequest.tsx";
import BottomActionBar from '../components/BottomActionBar.tsx'
import {submitNewRequest} from "../api/request.ts";
import {isValidEmailAddress, toNewSpaceRequest, type StructuredRequestDraft} from "../models/spaceRequest.ts";
import type {AdminDetails, Location, RequestDates, Requirements} from "../models/spaceRequest.ts";

const steps = [
    "Select Dates",
    "Select Location",
    "Select Requirements",
    "Administrators",
    "Confirmation"
];

// TODO pass this in
const agreementText = "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.";

export default function NewRequestPage({user}: {user: User}) {
    const navigate = useNavigate()
    const [activeStep, setActiveStep] = useState(0);
    const [submissionError, setSubmissionError] = useState<string | null>(null)
    const [submissionComplete, setSubmissionComplete] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [agreementAccepted, setAgreementAccepted] = useState(false)

    const [requestDates, setRequestDates] = useState<RequestDates>({
        startDate: null,
        endDate: null
    })
    const [datePickerErrors, setDatePickerErrors] = useState({startDate: false, endDate: false})

    const [requirements, setRequirements] = useState<Requirements>({
        couchRequired: false,
        sinkRequired: false,
        additionalRequirements: ""
    });

    const [adminDetails, setAdminDetails] = useState<AdminDetails>({
        costCode: "",
        budgetHolderName: "",
        budgetHolderEmail: ""
    });

    const [location, setLocation] = useState<Location>({
        regionId: null,
        regionName: null,
        siteId: null,
        siteName: null,
        buildingId: null,
        buildingName: null
    });

    const draft: StructuredRequestDraft = {
        user,
        requestDates,
        location,
        requirements,
        adminDetails
    }

    const isDateStepValid = requestDates.startDate !== null && requestDates.startDate.isValid() &&
        requestDates.endDate !== null && requestDates.endDate.isValid() &&
        !requestDates.endDate.isBefore(requestDates.startDate) &&
        requestDates.endDate.valueOf() - requestDates.startDate.valueOf() >= 60_000 &&
        !datePickerErrors.startDate && !datePickerErrors.endDate
    const isLocationStepValid = location.buildingId !== null &&
        Number.isInteger(location.buildingId) && location.buildingId > 0
    const isAdminStepValid = Boolean(adminDetails.costCode.trim() &&
        adminDetails.budgetHolderName.trim() && isValidEmailAddress(adminDetails.budgetHolderEmail))
    const isRequestDraftValid = isDateStepValid && isLocationStepValid && isAdminStepValid
    const isCurrentStepValid = activeStep === 0 ? isDateStepValid :
        activeStep === 1 ? isLocationStepValid :
            activeStep === 3 ? isAdminStepValid : true

    const handleDateValidationError = (field: 'startDate' | 'endDate', hasError: boolean) => {
        setDatePickerErrors(previous => ({...previous, [field]: hasError}))
    }
    
    const handleNext = () => {
        if (activeStep !== steps.length - 1 && !isCurrentStepValid) return

        if (activeStep === steps.length - 1) {
            handleFinish()
        } else {
            setActiveStep((prevActiveStep) => prevActiveStep + 1);
        }
    };

    const handleFinish = async () => {
        if (!agreementAccepted || !isRequestDraftValid || isSubmitting || submissionComplete) return

        setSubmissionError(null)
        setSubmissionComplete(false)
        setIsSubmitting(true)
        try {
            await submitNewRequest(toNewSpaceRequest(draft))
            setSubmissionComplete(true)
        } catch (error) {
            setSubmissionError(error instanceof Error ? error.message : 'Failed to submit request.')
        } finally {
            setIsSubmitting(false)
        }
    };

    const handleBack = () => {
        setActiveStep((prevActiveStep) => prevActiveStep - 1);
    };

    const handleCancel = () => {
        navigate('/requests')
    }

    return (
        <>
            <Typography component="h1" variant="h5" sx={{mb: 2}}>New Request</Typography>
            <Box role="region" aria-label="Request progress" tabIndex={0}
                 sx={{overflowX: 'auto', pt: {xs: 1, sm: 2}, pb: {xs: 3, sm: 4}}}>
                <Stepper activeStep={activeStep} sx={{minWidth: 680}}>
                    {steps.map((label) => (
                        <Step key={label}>
                            <StepLabel>{label}</StepLabel>
                        </Step>
                    ))}
                </Stepper>
            </Box>

            {/* (Show User Info and) Select value */}

            {activeStep === 0 &&
                <SelectDates user={user}
                             value={requestDates}
                             onChange={(v) => setRequestDates(v)}
                             onValidationError={handleDateValidationError}/>
            }

            {/* Location */}
            {activeStep == 1 &&
                <SelectLocation value={location} onChange={setLocation}/>
            }


            {/* Requirements */}
            {activeStep === 2 &&
                <SelectRequirements value={requirements} onChange={setRequirements}/>
            }

            {/* Admin fields */}
            {activeStep === 3 &&
                <SelectAdmin value={adminDetails} onChange={setAdminDetails}/>
            }

            {activeStep === 4 &&
                <ConfirmRequest agreementText={agreementText}
                                agreementAccepted={agreementAccepted}
                                onAgreementChange={setAgreementAccepted}
                                draft={draft}
                />
            }

            {submissionError && <Alert severity="error">{submissionError}</Alert>}
            {submissionComplete && <Alert severity="success">Request submitted.</Alert>}

            <BottomActionBar>
                <Button disabled={isSubmitting} onClick={handleCancel}>
                    {submissionComplete ? 'Requests' : 'Cancel'}
                </Button>
                <Button disabled={activeStep === 0} onClick={handleBack} sx={{ml: 'auto'}}>
                    Back
                </Button>
                <Button
                    variant="contained"
                    onClick={handleNext}
                    disabled={isSubmitting || submissionComplete ||
                        (activeStep === steps.length - 1 ? !agreementAccepted || !isRequestDraftValid :
                            !isCurrentStepValid)}
                >
                    {isSubmitting ? 'Submitting…' : activeStep === steps.length - 1 ? 'Finish' : 'Next'}
                </Button>
            </BottomActionBar>
        </>
    )
}

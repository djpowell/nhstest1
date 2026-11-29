import {
    Button, FormControlLabel, Radio, Step, StepLabel, Stepper, Typography
} from '@mui/material'

import {useEffect, useState} from "react";
import {fetchRegions, type Region} from "../api/regions.ts";
import {fetchSites, type Site} from "../api/sites.ts";
import {fetchBuildings, type Building} from "../api/buildings.ts";
import {fetchUser, type User} from "../api/user.ts";
import dayjs, {Dayjs} from 'dayjs';
import SelectDates from "../components/requestform/SelectDates.tsx";
import SelectLocation from "../components/requestform/SelectLocation.tsx";
import SelectRequirements from "../components/requestform/SelectRequirements.tsx";
import SelectAdmin from "../components/requestform/SelectAdmin.tsx";
import ConfirmRequest from "../components/requestform/ConfirmRequest.tsx";

const steps = [
    "Select Dates",
    "Select Location",
    "Select Requirements",
    "Administrators",
    "Confirmation"
];

/* TODO add a cancel button to the stepper? */

export default function NewRequestPage() {
    const [activeStep, setActiveStep] = useState(0);

    const handleNext = () => {
        if (activeStep === steps.length - 1) {
            // TODO
            window.alert('finished');
            handleFinish()
        } else {
            setActiveStep((prevActiveStep) => prevActiveStep + 1);
        }
    };

    const handleFinish = () => {
        // TODO 
    };

    const handleBack = () => {
        setActiveStep((prevActiveStep) => prevActiveStep - 1);
    };

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [sitesLoading, setSitesLoading] = useState(false)
    const [sitesError, setSitesError] = useState<string | null>(null)
    const [buildingsLoading, setBuildingsLoading] = useState(false)
    const [buildingsError, setBuildingsError] = useState<string | null>(null)
    const [user, setUser] = useState<User>()
    const [regions, setRegions] = useState<Region[]>([])
    const [sites, setSites] = useState<Site[]>([])
    const [buildings, setBuildings] = useState<Building[]>([])

    // TODO is <number | null> wrong here
    const [region, setRegion] = useState<number | null>(null)
    const [site, setSite] = useState<number | null>(null)
    const [building, setBuilding] = useState<number | null>(null)
    
    const [startDate, setStartDate] = useState<Dayjs | null>(null)
    const [endDate, setEndDate] = useState<Dayjs | null>(null)

    useEffect(() => {
        const controller = new AbortController()

        fetchUser(controller.signal)
            .then(data => {
                if (!controller.signal.aborted) setUser(data)
            })
            .catch(err => {
                if (!controller.signal.aborted) {
                    setError(err instanceof Error ? err.message : 'Failed to load user')
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false)
            })

        return () => controller.abort()
    }, [])
    
    useEffect(() => {
        const controller = new AbortController()

        fetchRegions(controller.signal)
            .then(data => {
                if (!controller.signal.aborted) setRegions(data)
            })
            .catch(err => {
                if (!controller.signal.aborted) {
                    setError(err instanceof Error ? err.message : 'Failed to load regions')
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false)
            })

        return () => controller.abort()
    }, [])

    useEffect(() => {
        if (region === null) return

        const controller = new AbortController()

        fetchSites(region, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) setSites(data)
            })
            .catch(err => {
                if (!controller.signal.aborted) {
                    setSites([])
                    setSitesError(err instanceof Error ? err.message : 'Failed to load sites')
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setSitesLoading(false)
            })

        return () => controller.abort()
    }, [region])

    useEffect(() => {
        if (region === null || site === null) return

        const controller = new AbortController()

        fetchBuildings(region, site, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) setBuildings(data)
            })
            .catch(err => {
                if (!controller.signal.aborted) {
                    setBuildings([])
                    setBuildingsError(err instanceof Error ? err.message : 'Failed to load buildings')
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setBuildingsLoading(false)
            })

        return () => controller.abort()
    }, [region, site])

    const selectRegion = (regionId: number | null) => {
        if (regionId === region) return

        setRegion(regionId)
        setSite(null)
        setBuilding(null)
        setSitesLoading(regionId !== null)
        setBuildingsLoading(false)
        setSites([])
        setBuildings([])
        setSitesError(null)
        setBuildingsError(null)
    }

    const selectSite = (siteId: number | null) => {
        if (siteId === site) return

        setSite(siteId)
        setBuilding(null)
        setBuildingsLoading(siteId !== null && region !== null)
        setBuildings([])
        setBuildingsError(null)
    }

    return (
        <>
            <Typography component="h1" variant="h4">New Request</Typography>
            <Typography>TODO</Typography>
            
            <Stepper activeStep={activeStep}>
                {steps.map((label) => (
                    <Step key={label}>
                        <StepLabel>{label}</StepLabel>
                    </Step>
                ))}
            </Stepper>

            {/* (Show User Info and) Select dates */}

            {activeStep === 0 && user &&
                /* TODO should I just pass a hook in or something */
                /* TODO check loaded instead of user */
                <SelectDates user={user}
                             endDate={endDate}
                             startDate={startDate}
                             onStartDateChanged={(newValue) => setStartDate(newValue)} 
                             onEndDateChanged={(newValue) => setEndDate(newValue)}/>
            }

{/* Location */}
            {activeStep == 1 &&

                <SelectLocation loading={loading} error={error} region={region}
                                onChange={(_event, value) => selectRegion(value ? Number(value) : null)}
                                regions={regions} callbackfn={regionOption => (
                    <FormControlLabel key={regionOption.regionId} value={regionOption.regionId.toString()}
                                      control={<Radio disabled={loading || !!error}/>}
                                      label={regionOption.regionName}/>
                )}/>

            }

            
            {/* Requirements */}
            {activeStep === 2 &&
            <SelectRequirements/>
            }

            {/* Admin fields */}
            {activeStep === 3 &&
            <SelectAdmin/>
            }

            {/* TODO add confirmation with agreement */}
            {/* TODO add notification that submission succeeded */}


            {/* Confirmation */}

            {activeStep === 4 &&
                <ConfirmRequest/>
            }


            {/* Stepper navigation */}
            <Button disabled={activeStep === 0} onClick={handleBack}>
                Back
            </Button>
            <Button
                variant="contained"
                onClick={handleNext}
                sx={{ ml: 1 }}
            >
                {activeStep === steps.length - 1 ? 'Finish' : 'Next'}
            </Button>
        </>
    )
}

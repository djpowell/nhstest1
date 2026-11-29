import {
    Autocomplete, Button, Checkbox, FormControlLabel, Radio, RadioGroup, Step, StepLabel, Stepper,
    Table,
    TableBody, TableCell, TableRow, TextField, Typography
} from '@mui/material'

import {useEffect, useState} from "react";
import {fetchRegions, type Region} from "../api/regions.ts";
import {fetchSites, type Site} from "../api/sites.ts";
import {fetchBuildings, type Building} from "../api/buildings.ts";
import {fetchUser, type User} from "../api/user.ts";
import dayjs, {Dayjs} from 'dayjs';
import {DatePicker, DateTimePicker, TimePicker} from "@mui/x-date-pickers";

export default function NewRequestPage() {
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

            <Table>
                <TableBody>
                    <TableRow>
                        <TableCell component="th">User Id</TableCell>
                        <TableCell component="td">{user?.userId}</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell component="th">Name</TableCell>
                        <TableCell component="td">{user?.userName}</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell component="th">Email</TableCell>
                        <TableCell component="td">{user?.email}</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell component="th">Role</TableCell>
                        <TableCell component="td">{user?.role}</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell component="th">Cost Code</TableCell>
                        <TableCell component="td">
                            <TextField label="Cost Code"/>
                        </TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell component="th">Budget Holder Name</TableCell>
                        <TableCell component="td">
                            <TextField label="Budget Holder Name"/>
                        </TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell component="th">Budget Holder Email</TableCell>
                        <TableCell component="td">
                            <TextField label="Budget Holder Email"/>
                        </TableCell>
                    </TableRow>
                    {/* TODO trying separate time */}
                    <TableRow>
                        <TableCell component="th">Request Start Date</TableCell>
                        <TableCell component="td">
                            <DatePicker label="Start Date"
                                        defaultValue={dayjs('2022-04-17')}
                                        onChange={(newValue) => setStartDate(newValue)}
                            />
                            <TimePicker label="Start Time"
                                        ampm={false}
                                        defaultValue={dayjs('2022-04-17')}
                                        onChange={(newValue) => setStartDate(newValue)}
                            />
                        </TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell component="th">Request End Date</TableCell>
                        <TableCell component="td">
                            <TimePicker
                                label="End Time"
                                // TODO value or defaultValue
                                value={endDate}
                                ampm={false}
                                // minDate={startDate}
                                onChange={(newValue) => setEndDate(newValue)}
                            />
                        </TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell component="th">Request Start Date</TableCell>
                        <TableCell component="td">
                            <DateTimePicker label="Start Date"
                                        defaultValue={dayjs('2022-04-17')}
                                        onChange={(newValue) => setStartDate(newValue)}
                            />
                        </TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell component="th">Request End Date</TableCell>
                        <TableCell component="td">
                            <DateTimePicker
                                label="End Date"
                                // TODO value or defaultValue
                                value={endDate}
                                // minDate={startDate}
                                onChange={(newValue) => setEndDate(newValue)}
                            />
                        </TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell component="th">Sink Required</TableCell>
                        <TableCell component="td">
                            <FormControlLabel control={<Checkbox defaultChecked />} label="Sink Required" />
                        </TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell component="th">Clinical Couch Required</TableCell>
                        <TableCell component="td">
                            <FormControlLabel control={<Checkbox defaultChecked />} label="Clinical Couch Required" />
                        </TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell component="th">Additional Requirements</TableCell>
                        <TableCell component="td">
                            <TextField
                                label="Additional Requirements"
                                multiline
                                minRows={3}
                                maxRows={8}
                            />
                        </TableCell>
                    </TableRow>
                </TableBody>
            </Table>
            
            <Stepper>
                <Step key="step1">
                    <StepLabel>Step 1</StepLabel>
                </Step>
                <Step key="step2">
                    <StepLabel>Step 2</StepLabel>
                </Step>
                <Step key="step3">
                    <StepLabel>Step 3</StepLabel>
                </Step>
                <Step key="step4">
                    <StepLabel>Step 4</StepLabel>
                </Step>
            </Stepper>

            {loading &&
                <Typography>Loading regions...</Typography>}
            {error &&
                <Typography color="error">{error}</Typography>}
            <Typography component="h2" variant="h4">Select region:</Typography>

            <RadioGroup
                name="radio-buttons-group"
                value={region?.toString() ?? ''}
                onChange={(_event, value) => selectRegion(value ? Number(value) : null)}
            >
                {regions.map(regionOption => (
                    <FormControlLabel key={regionOption.regionId} value={regionOption.regionId.toString()}
                                      control={<Radio disabled={loading || !!error}/>}
                                      label={regionOption.regionName}/>
                ))}

            </RadioGroup>

            <Autocomplete
                options={regions}
                getOptionLabel={(regionOption) => regionOption.regionName}
                isOptionEqualToValue={(option, value) => option.regionId === value.regionId}
                value={regions.find(regionOption => regionOption.regionId === region) ?? null}
                disabled={loading || !!error}
                onChange={(_event, newValue) => selectRegion(newValue?.regionId ?? null)}
                sx={{ width: 300 }}
                renderInput={(params) => (
                    <TextField {...params} label="Region" />
                )}
            />

            {sitesError &&
                <Typography color="error">{sitesError}</Typography>}
            <Autocomplete
                options={sites}
                getOptionLabel={(siteOption) => siteOption.siteName}
                isOptionEqualToValue={(option, value) => option.siteId === value.siteId}
                value={sites.find(siteOption => siteOption.siteId === site) ?? null}
                disabled={region === null || sitesLoading}
                loading={sitesLoading}
                onChange={(_event, newValue) => selectSite(newValue?.siteId ?? null)}
                sx={{ width: 300 }}
                renderInput={(params) => (
                    <TextField {...params} label="Site" />
                )}
            />

            {buildingsError &&
                <Typography color="error">{buildingsError}</Typography>}
            <Autocomplete
                options={buildings}
                getOptionLabel={(buildingOption) => buildingOption.buildingName}
                isOptionEqualToValue={(option, value) => option.buildingId === value.buildingId}
                value={buildings.find(buildingOption => buildingOption.buildingId === building) ?? null}
                disabled={site === null || buildingsLoading}
                loading={buildingsLoading}
                onChange={(_event, newValue) => setBuilding(newValue?.buildingId ?? null)}
                sx={{ width: 300 }}
                renderInput={(params) => (
                    <TextField {...params} label="Building" />
                )}
            />

            <Button variant="contained">Back</Button>
            <Button variant="contained">Next</Button>
        </>
    )
}

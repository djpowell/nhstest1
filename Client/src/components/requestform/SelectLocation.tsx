import {Alert, Autocomplete, Table, TableBody, TableCell, TableRow, TextField} from "@mui/material";
import {useEffect, useState} from "react";
import {fetchBuildings, type Building} from "../../api/buildings.ts";
import {fetchRegions, type Region} from "../../api/regions.ts";
import {fetchSites, type Site} from "../../api/sites.ts";
import type {Location} from "../../models/spaceRequest.ts";

export type {Location} from "../../models/spaceRequest.ts";

interface SelectLocationProps {
    value: Location;
    onChange: (value: Location) => void;
}

export default function SelectLocation({value, onChange}: SelectLocationProps) {
    const [regions, setRegions] = useState<Region[]>([]);
    const [regionsLoading, setRegionsLoading] = useState(true);
    const [regionsError, setRegionsError] = useState<string | null>(null);
    const [sitesResult, setSitesResult] = useState<{
        regionId: number;
        options: Site[];
        error: string | null;
    } | null>(null);
    const [buildingsResult, setBuildingsResult] = useState<{
        regionId: number;
        siteId: number;
        options: Building[];
        error: string | null;
    } | null>(null);

    useEffect(() => {
        const controller = new AbortController();

        fetchRegions(controller.signal)
            .then(data => {
                if (!controller.signal.aborted) setRegions(data);
            })
            .catch(err => {
                if (!controller.signal.aborted) {
                    setRegionsError(err instanceof Error ? err.message : "Failed to load regions");
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setRegionsLoading(false);
            });

        return () => controller.abort();
    }, []);

    useEffect(() => {
        if (value.regionId === null) {
            return;
        }

        const controller = new AbortController();
        const regionId = value.regionId;

        fetchSites(regionId, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) {
                    setSitesResult({regionId, options: data, error: null});
                }
            })
            .catch(err => {
                if (!controller.signal.aborted) {
                    setSitesResult({
                        regionId,
                        options: [],
                        error: err instanceof Error ? err.message : "Failed to load sites"
                    });
                }
            });

        return () => controller.abort();
    }, [value.regionId]);

    useEffect(() => {
        if (value.regionId === null || value.siteId === null) {
            return;
        }

        const controller = new AbortController();
        const regionId = value.regionId;
        const siteId = value.siteId;

        fetchBuildings(regionId, siteId, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) {
                    setBuildingsResult({regionId, siteId, options: data, error: null});
                }
            })
            .catch(err => {
                if (!controller.signal.aborted) {
                    setBuildingsResult({
                        regionId,
                        siteId,
                        options: [],
                        error: err instanceof Error ? err.message : "Failed to load buildings"
                    });
                }
            });

        return () => controller.abort();
    }, [value.regionId, value.siteId]);

    const sitesLoading = value.regionId !== null && sitesResult?.regionId !== value.regionId;
    const sitesError = value.regionId !== null && sitesResult?.regionId === value.regionId
        ? sitesResult.error
        : null;
    const availableSites = value.regionId !== null && sitesResult?.regionId === value.regionId
        ? sitesResult.options
        : [];
    const buildingsLoading = value.regionId !== null && value.siteId !== null &&
        (buildingsResult?.regionId !== value.regionId || buildingsResult.siteId !== value.siteId);
    const buildingsError = value.regionId !== null && value.siteId !== null &&
        buildingsResult?.regionId === value.regionId && buildingsResult.siteId === value.siteId
        ? buildingsResult.error
        : null;
    const availableBuildings = value.regionId !== null && value.siteId !== null &&
        buildingsResult?.regionId === value.regionId && buildingsResult.siteId === value.siteId
        ? buildingsResult.options
        : [];

    return <Table><TableBody>
        <TableRow><TableCell component="th" scope="row">Region</TableCell><TableCell>
        {regionsError && <Alert severity="error">{regionsError}</Alert>}
        <Autocomplete
            options={regions}
            value={value.regionId === null ? null : {regionId: value.regionId, regionName: value.regionName ?? ""}}
            onChange={(event, selectedRegion) => {
                void event;
                const regionChanged = selectedRegion === null || selectedRegion.regionId !== value.regionId;
                onChange({
                    ...value,
                    regionId: selectedRegion?.regionId ?? null,
                    regionName: selectedRegion?.regionName ?? null,
                    siteId: regionChanged ? null : value.siteId,
                    siteName: regionChanged ? null : value.siteName,
                    buildingId: regionChanged ? null : value.buildingId,
                    buildingName: regionChanged ? null : value.buildingName
                });
            }}
            loading={regionsLoading}
            loadingText="Loading regions..."
            noOptionsText={regionsError ? "Unable to load regions" : "No regions available"}
            getOptionLabel={region => region.regionName}
            getOptionKey={region => region.regionId}
            isOptionEqualToValue={(option, selectedRegion) => option.regionId === selectedRegion.regionId}
            renderInput={params => <TextField {...params} label="Region" />}
        />
        </TableCell></TableRow>
        <TableRow><TableCell component="th" scope="row">Site</TableCell><TableCell>
        {value.regionId !== null && sitesError && <Alert severity="error">{sitesError}</Alert>}
        <Autocomplete
            options={availableSites}
            value={value.siteId === null ? null : {siteId: value.siteId, siteName: value.siteName ?? ""}}
            onChange={(event, selectedSite) => {
                void event;
                const siteChanged = selectedSite === null || selectedSite.siteId !== value.siteId;
                onChange({
                    ...value,
                    siteId: selectedSite?.siteId ?? null,
                    siteName: selectedSite?.siteName ?? null,
                    buildingId: siteChanged ? null : value.buildingId,
                    buildingName: siteChanged ? null : value.buildingName
                });
            }}
            disabled={value.regionId === null || sitesLoading}
            loading={value.regionId !== null && sitesLoading}
            loadingText="Loading sites..."
            noOptionsText={value.regionId === null ? "Select a region first" :
                sitesError ? "Unable to load sites" : "No sites available"}
            getOptionLabel={site => site.siteName}
            getOptionKey={site => site.siteId}
            isOptionEqualToValue={(option, selectedSite) => option.siteId === selectedSite.siteId}
            renderInput={params => <TextField {...params} label="Site" />}
        />
        </TableCell></TableRow>
        <TableRow><TableCell component="th" scope="row">Building</TableCell><TableCell>
        {value.regionId !== null && value.siteId !== null && buildingsError &&
            <Alert severity="error">{buildingsError}</Alert>}
        <Autocomplete
            options={availableBuildings}
            value={value.buildingId === null ? null : {
                buildingId: value.buildingId,
                buildingName: value.buildingName ?? ""
            }}
            onChange={(event, selectedBuilding) => {
                void event;
                onChange({
                    ...value,
                    buildingId: selectedBuilding?.buildingId ?? null,
                    buildingName: selectedBuilding?.buildingName ?? null
                });
            }}
            disabled={value.regionId === null || value.siteId === null || buildingsLoading}
            loading={value.regionId !== null && value.siteId !== null && buildingsLoading}
            loadingText="Loading buildings..."
            noOptionsText={value.siteId === null ? "Select a site first" :
                buildingsError ? "Unable to load buildings" : "No buildings available"}
            getOptionLabel={building => building.buildingName}
            getOptionKey={building => building.buildingId}
            isOptionEqualToValue={(option, selectedBuilding) => option.buildingId === selectedBuilding.buildingId}
            renderInput={params =>
                <TextField {...params} label="Building" required helperText="Select a building to continue."/>}
        />
        </TableCell></TableRow>
    </TableBody></Table>;
}
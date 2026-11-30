import {ComponentPreview, Previews} from "@react-buddy/ide-toolbox";
import {PaletteTree} from "./palette";
import RequestsPage from "../pages/RequestsPage.tsx";
import LaunchPage from "../pages/LaunchPage.tsx";
import LoginPage from "../pages/LoginPage.tsx";
import NewRequestPage from "../pages/NewRequestPage.tsx";
import NotFoundPage from "../pages/NotFoundPage.tsx";
import RequestDetailsPage, {RequestDetailsTable} from "../pages/RequestDetailsPage.tsx";
import ConfirmRequest from "../components/requestform/ConfirmRequest.tsx";
import SelectAdmin from "../components/requestform/SelectAdmin.tsx";
import {useState} from "react";
import SelectDates, {type RequestDates} from "../components/requestform/SelectDates.tsx";
import type {User} from "../api/user.ts";
import {MemoryRouter, Route, Routes} from "react-router";
import type {SpaceRequestDetails} from "../api/request.ts";

const ComponentPreviews = () => {
    
    const [admin, setAdmin] = useState({
        costCode: "CC-001",
        budgetHolderName: "Mr Admin",
        budgetHolderEmail: "admin@example.com"
    });
    
    const [requestDates, setRequestDates] = useState<RequestDates>({
        startDate: null,
        endDate: null
    });
    
    const [user, setUser] = useState<User>({
        userId: 1,
        userName: "Preview User",
        role: "admin",
        email: "preview@example.com"
    })
    
    const request: SpaceRequestDetails = {
        spaceRequestId: 101,
        buildingId: 12,
        buildingName: "Riverside House",
        siteId: 3,
        siteName: "London Campus",
        regionId: 1,
        regionName: "South East",
        statusId: 2,
        statusCaption: "Approved",
        budgetHolderEmail: "admin@example.com",
        budgetHolderName: "Mr Admin",
        costCode: "CC-001",
        couchRequired: true,
        sinkRequired: false,
        requestApprovedTime: "2026-03-16T14:30:00Z",
        requestCreatedTime: "2026-03-15T09:00:00Z",
        requestedStartTime: "2026-04-01T09:00:00Z",
        requestedEndTime: "2026-04-01T17:00:00Z",
        userId: 1,
        name: "Preview User",
        email: "preview@example.com",
        roleId: 1,
        roleCaption: "Admin",
        additionalRequirements: "Please provide a quiet room near the main entrance."
    };

    return (
        <Previews palette={<PaletteTree/>}>
            <ComponentPreview path="/Page">
                <RequestsPage />
            </ComponentPreview>
            <ComponentPreview path="/LaunchPage">
                <LaunchPage/>
            </ComponentPreview>
            <ComponentPreview path="/LoginPage">
                <LoginPage/>
            </ComponentPreview>
            <ComponentPreview path="/NewRequestPage">
                <NewRequestPage user={user} />
            </ComponentPreview>
            <ComponentPreview path="/NotFoundPage">
                <NotFoundPage/>
            </ComponentPreview>
            <ComponentPreview path="/RequestDetailsPage">
                <MemoryRouter initialEntries={['/requests/1']}>
                    <Routes>
                        <Route path="/requests/:requestId" element={<RequestDetailsPage />} />
                    </Routes>
                </MemoryRouter>
            </ComponentPreview>
            <ComponentPreview path="/ConfirmRequest">
                <ConfirmRequest agreementText={"Lorem ipsum"}/>
            </ComponentPreview>
            <ComponentPreview path="/SelectAdmin">
                <SelectAdmin value={admin}
                             onChange={value => {
                                 console.log(value);
                                 setAdmin(prevState => (value));
                             }}/>
            </ComponentPreview>
            <ComponentPreview path="/SelectDates">
                <SelectDates user={user}
                             value={requestDates}
                             onChange={value => {
                                 console.log(value);
                                 setRequestDates(prevState => (value));
                             }}/>
            </ComponentPreview>
            <ComponentPreview path="/RequestDetailsTable">
                <RequestDetailsTable request={request} />
            </ComponentPreview>
            <ComponentPreview path="/RequestDetailsPage">
                <RequestDetailsPage/>
            </ComponentPreview>
        </Previews>
    )
        ;
};

export default ComponentPreviews;
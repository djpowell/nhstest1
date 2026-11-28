import {ComponentPreview, Previews} from "@react-buddy/ide-toolbox";
import {PaletteTree} from "./palette";
import RequestsPage from "../pages/RequestsPage.tsx";
import LaunchPage from "../pages/LaunchPage.tsx";
import LoginPage from "../pages/LoginPage.tsx";
import NewRequestPage from "../pages/NewRequestPage.tsx";
import NotFoundPage from "../pages/NotFoundPage.tsx";
import RequestDetailsPage from "../pages/RequestDetailsPage.tsx";

const ComponentPreviews = () => {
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
                <NewRequestPage/>
            </ComponentPreview>
            <ComponentPreview path="/NotFoundPage">
                <NotFoundPage/>
            </ComponentPreview>
            <ComponentPreview path="/RequestDetailsPage">
                <RequestDetailsPage/>
            </ComponentPreview>
        </Previews>
    );
};

export default ComponentPreviews;
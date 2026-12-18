import { EndpointsList } from "@/components/custom-portal/endpoints-list";
import { getCustomPortalLayout } from "@/components/custom-portal/page";
import { NextPageWithLayout } from "@/pages/_app";

const Page: NextPageWithLayout = () => <EndpointsList />;

Page.getLayout = (page) => getCustomPortalLayout(page, "Endpoints");

export default Page;

import { EventCatalog } from "@/components/custom-portal/event-catalog";
import { getCustomPortalLayout } from "@/components/custom-portal/page";
import { NextPageWithLayout } from "@/pages/_app";

const Page: NextPageWithLayout = () => <EventCatalog />;

Page.getLayout = (page) => getCustomPortalLayout(page, "Event catalog");

export default Page;

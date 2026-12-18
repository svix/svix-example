import { MessagesList } from "@/components/custom-portal/messages-list";
import { getCustomPortalLayout } from "@/components/custom-portal/page";
import { NextPageWithLayout } from "@/pages/_app";

const Page: NextPageWithLayout = () => <MessagesList />;

Page.getLayout = (page) => getCustomPortalLayout(page, "Message logs");

export default Page;

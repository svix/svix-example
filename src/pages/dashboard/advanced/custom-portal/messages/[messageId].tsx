import { MessageDetail } from "@/components/custom-portal/message-detail";
import { getCustomPortalLayout } from "@/components/custom-portal/page";
import { firstQueryValue } from "@/components/custom-portal/paths";
import { Skeleton } from "@/components/ui/skeleton";
import { NextPageWithLayout } from "@/pages/_app";
import { useRouter } from "next/router";

const Page: NextPageWithLayout = () => {
  const router = useRouter();
  const messageId = firstQueryValue(router.query.messageId);

  if (!router.isReady || !messageId) {
    return <Skeleton className="h-64 w-full" />;
  }

  return <MessageDetail key={messageId} messageId={messageId} />;
};

Page.getLayout = (page) => getCustomPortalLayout(page, "Message");

export default Page;

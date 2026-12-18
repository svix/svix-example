import { EndpointDetail } from "@/components/custom-portal/endpoint-detail";
import { getCustomPortalLayout } from "@/components/custom-portal/page";
import { firstQueryValue } from "@/components/custom-portal/paths";
import { Skeleton } from "@/components/ui/skeleton";
import { NextPageWithLayout } from "@/pages/_app";
import { useRouter } from "next/router";

const Page: NextPageWithLayout = () => {
  const router = useRouter();
  const endpointId = firstQueryValue(router.query.endpointId);

  if (!router.isReady || !endpointId) {
    return <Skeleton className="h-64 w-full" />;
  }

  return <EndpointDetail key={endpointId} endpointId={endpointId} />;
};

Page.getLayout = (page) => getCustomPortalLayout(page, "Endpoint");

export default Page;

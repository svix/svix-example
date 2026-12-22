import { getClientUser, postWithAuth } from "@/auth";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery } from "@tanstack/react-query";
import { NextPageWithLayout } from "@/pages/_app";
import { useRouter } from "next/router";

import "svix-react/style.css";
import { SiteHeader } from "@/components/site-header";
import { AppPortal } from "svix-react";
import Head from "next/head";

function getURLWithCustomizations(url: string) {
  const urlObj = new URL(url);
  urlObj.searchParams.set("noGutters", "true");
  return urlObj.toString();
}

const Page: NextPageWithLayout = () => {
  const username = getClientUser();
  const { query, isReady } = useRouter();
  const portalUrlParam = typeof query.portalUrl === "string" ? query.portalUrl : undefined;
  const portalQuery = useQuery({
    queryKey: ["app-portal-url", username],
    queryFn: async () => {
      const res = await postWithAuth(username, "/api/provider/app-portal", {});
      return getURLWithCustomizations(res.url);
    },
    enabled: isReady && !portalUrlParam,
  });
  const appPortal = portalUrlParam
    ? getURLWithCustomizations(portalUrlParam)
    : portalQuery.data;

  return (
    <>
      <Head>
        <title>Webhooks | Anvil Technologies</title>
      </Head>
      <div className="flex flex-1 flex-col">
        <SiteHeader title="Webhooks" />
        <div className="p-6">
          <AppPortal fullSize url={appPortal} />
        </div>
      </div>
    </>
  );
};

Page.getLayout = (page: React.ReactNode) => {
  return <DashboardLayout>{page}</DashboardLayout>;
};

export default Page;

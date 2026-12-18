import { portalPaths } from "@/components/custom-portal/paths";
import { getCustomPortalLayout } from "@/components/custom-portal/page";
import { NextPageWithLayout } from "@/pages/_app";
import { useRouter } from "next/router";
import { useEffect } from "react";

const Page: NextPageWithLayout = () => {
  const router = useRouter();

  useEffect(() => {
    router.replace(portalPaths.endpoints);
  }, [router]);

  return null;
};

Page.getLayout = (page) => getCustomPortalLayout(page, "Custom Portal");

export default Page;

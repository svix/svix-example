import { portalPaths } from "@/components/custom-portal/paths";
import { getCustomPortalLayout } from "@/components/custom-portal/page";
import { NextPageWithLayout } from "@/pages/_app";
import type { GetServerSideProps } from "next";

export const getServerSideProps: GetServerSideProps = async () => ({
  redirect: {
    destination: portalPaths.endpoints,
    permanent: false,
  },
});

const Page: NextPageWithLayout = () => null;

Page.getLayout = (page) => getCustomPortalLayout(page, "Custom Portal");

export default Page;

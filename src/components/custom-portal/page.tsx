import DashboardLayout from "@/components/layout/dashboard-layout";
import Head from "next/head";
import type { ReactNode } from "react";
import { CustomPortalLayout } from "./layout";

export function getCustomPortalLayout(page: ReactNode, title: string) {
  return (
    <DashboardLayout>
      <Head>
        <title>{`${title} | Custom Portal | Anvil Technologies`}</title>
      </Head>
      <CustomPortalLayout>{page}</CustomPortalLayout>
    </DashboardLayout>
  );
}

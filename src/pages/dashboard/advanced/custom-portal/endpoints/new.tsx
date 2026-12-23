import { EndpointForm } from "@/components/custom-portal/endpoint-form";
import { PortalBreadcrumbs } from "@/components/custom-portal/layout";
import { getCustomPortalLayout } from "@/components/custom-portal/page";
import { portalPaths } from "@/components/custom-portal/paths";
import { PageHeader } from "@/components/custom-portal/ui/page-header";
import { Panel } from "@/components/custom-portal/ui/panel";
import { NextPageWithLayout } from "@/pages/_app";
import { useRouter } from "next/router";

const Page: NextPageWithLayout = () => {
  const router = useRouter();
  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader
        breadcrumbs={
          <PortalBreadcrumbs
            items={[
              { href: portalPaths.endpoints, label: "Endpoints" },
              { label: "New endpoint" },
            ]}
          />
        }
        title="New endpoint"
        description="Add a URL that receives webhook messages for this application."
      />
      <Panel>
        <EndpointForm onCancel={() => router.push(portalPaths.endpoints)} />
      </Panel>
    </div>
  );
};

Page.getLayout = (page) => getCustomPortalLayout(page, "New endpoint");

export default Page;

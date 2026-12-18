import { EndpointForm } from "@/components/custom-portal/endpoint-form";
import { PortalBreadcrumbs } from "@/components/custom-portal/layout";
import { getCustomPortalLayout } from "@/components/custom-portal/page";
import { portalPaths } from "@/components/custom-portal/paths";
import { PageHeader } from "@/components/custom-portal/ui";
import { Card, CardContent } from "@/components/ui/card";
import { Plus } from "lucide-react";
import { NextPageWithLayout } from "@/pages/_app";

const Page: NextPageWithLayout = () => {
  return (
    <div className="space-y-4">
      <PortalBreadcrumbs
        items={[
          { href: portalPaths.endpoints, label: "Endpoints" },
          { label: "New endpoint" },
        ]}
      />
      <PageHeader
        icon={Plus}
        title="Create endpoint"
        description="Add a URL that should receive webhook messages for this application."
      />
      <Card className="max-w-2xl">
        <CardContent>
          <EndpointForm />
        </CardContent>
      </Card>
    </div>
  );
};

Page.getLayout = (page) => getCustomPortalLayout(page, "New endpoint");

export default Page;

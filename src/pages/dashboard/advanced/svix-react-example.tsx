import { getClientUser, postWithAuth } from "@/auth";
import { ExampleIntro } from "@/components/custom-portal/layout";
import { useQuery } from "@tanstack/react-query";
import { SvixProvider, useMessages } from "svix-react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { NextPageWithLayout } from "@/pages/_app";
import { SiteHeader } from "@/components/site-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import WebhookDialog from "@/components/webhook-dialog";
import Head from "next/head";

const EmptyState = () => {
  return (
    <Card className="w-full">
      <CardContent className="flex flex-col items-center justify-center py-12">
        <div className="rounded-full bg-muted p-3">
          <svg
            className="h-6 w-6 text-muted-foreground"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              vectorEffect="non-scaling-stroke"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"
            />
          </svg>
        </div>
        <h3 className="mt-4 text-lg font-semibold">No messages</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Get started by sending a few messages.
        </p>
        <WebhookDialog trigger={<Button className="mt-6">Send message</Button>} />
      </CardContent>
    </Card>
  );
};

const InboundMessages = () => {
  const { data: messages, loading } = useMessages();
  if (loading || !messages) {
    return <div>Loading messages...</div>;
  }

  if (messages.length === 0) {
    return <EmptyState />;
  }

  return (
    <div>
      {messages.map((m, index) => (
        <div key={m.id}>
          <div className="flex items-center gap-4">
            <div className="rounded-full bg-muted p-2">
              <img
                className="h-6 w-6"
                src="https://img.icons8.com/external-sbts2018-outline-color-sbts2018/58/null/external-subscribe-basic-ui-elements-2.2-sbts2018-outline-color-sbts2018.png"
                alt=""
              />
            </div>
            <div className="flex-1 space-y-1">
              <p className="font-medium">{m.eventType}</p>
              <p className="text-sm text-muted-foreground">{"@" + m.id}</p>
              <p className="text-sm text-muted-foreground">
                <time dateTime={m.timestamp.toISOString()}>
                  {new Date(m.timestamp).toLocaleString()}
                </time>
              </p>
            </div>
          </div>
          {index < messages.length - 1 && (
            <div className="my-5 border-t border-gray-200" />
          )}
        </div>
      ))}
    </div>
  );
};

const Page: NextPageWithLayout = () => {
  const username = getClientUser();
  const tokenQuery = useQuery({
    queryKey: ["app-portal-token", username],
    queryFn: async () => {
      const res = await postWithAuth(username, "/api/provider/app-portal", {});
      return res.token as string;
    },
  });
  const token = tokenQuery.data;

  let body = <div>Token not set</div>;
  if (!username) {
    body = <div>App Id not configured</div>;
  } else if (token) {
    body = (
      <SvixProvider
        appId={username}
        token={token}
        options={{ serverUrl: process.env.NEXT_PUBLIC_SVIX_SERVER_URL }}
      >
        <InboundMessages />
      </SvixProvider>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader title="Custom Webhooks Portal" />
      <div className="flex w-full flex-1 flex-col gap-6 px-4 pt-4 pb-12 lg:px-6">
        <ExampleIntro mode="simple" />
        {body}
      </div>
    </div>
  );
};

Page.getLayout = (page: React.ReactNode) => {
  return (
    <>
      <DashboardLayout>
        <Head>
          <title>Custom Webhooks Portal | Anvil Technologies</title>
        </Head>
        {page}
      </DashboardLayout>
    </>
  );
};

export default Page;

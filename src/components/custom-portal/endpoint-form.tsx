import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { zodResolver } from "@hookform/resolvers/zod";
import { Search } from "lucide-react";
import { useRouter } from "next/router";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useEventTypes, useSvix } from "svix-react";
import { z } from "zod";
import { portalPaths } from "./paths";
import { generateSvixPlayRequestUrl } from "./play";
import { SvixPlayHelper } from "./svix-play";
import { ErrorAlert, TableSkeleton, getErrorMessage } from "./ui";

const endpointFormSchema = z.object({
  url: z.url({
    protocol: /^https$/,
    error: "Enter a valid HTTPS URL",
  }),
  description: z.string().optional(),
  eventTypes: z.array(z.string()),
});

export type EndpointFormValues = z.infer<typeof endpointFormSchema>;

export function EndpointForm({
  endpointId,
  defaultValues,
  onSaved,
  onCancel,
}: {
  endpointId?: string;
  defaultValues?: Partial<EndpointFormValues>;
  onSaved?: () => void;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const { svix, appId } = useSvix();
  const eventTypes = useEventTypes({ limit: 250 });
  const [eventQuery, setEventQuery] = useState("");
  const form = useForm<EndpointFormValues>({
    resolver: zodResolver(endpointFormSchema),
    defaultValues: {
      url: defaultValues?.url ?? "",
      description: defaultValues?.description ?? "",
      eventTypes: defaultValues?.eventTypes ?? [],
    },
  });

  async function onSubmit(values: EndpointFormValues) {
    const eventTypesValue = values.eventTypes.length > 0 ? values.eventTypes : null;
    try {
      if (endpointId) {
        await svix.endpoint.patch(appId, endpointId, {
          url: values.url,
          description: values.description ?? "",
          eventTypes: eventTypesValue,
        });
        toast.success("Endpoint updated");
        onSaved?.();
      } else {
        const endpoint = await svix.endpoint.create(appId, {
          url: values.url,
          description: values.description ?? "",
          eventTypes: eventTypesValue,
        });
        toast.success("Endpoint created");
        await router.push(portalPaths.endpoint(endpoint.id));
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Endpoint URL</FormLabel>
              <FormControl>
                <Input placeholder="https://example.com/webhooks" {...field} />
              </FormControl>
              <FormMessage />
              <SvixPlayHelper
                url={field.value}
                onUsePlay={() =>
                  form.setValue("url", generateSvixPlayRequestUrl(), {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Description{" "}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </FormLabel>
              <FormControl>
                <Textarea rows={2} placeholder="What this endpoint is for" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="eventTypes"
          render={({ field }) => (
            <EventTypePicker
              error={eventTypes.error}
              loading={Boolean(eventTypes.loading && !eventTypes.data)}
              eventTypes={eventTypes.data ?? []}
              query={eventQuery}
              onQueryChange={setEventQuery}
              selected={field.value ?? []}
              onChange={field.onChange}
            />
          )}
        />
        <div className="-mx-5 -mb-5 flex items-center justify-end gap-2 rounded-b-xl border-t bg-muted/30 px-5 py-3">
          {onCancel ? (
            <Button
              type="button"
              variant="outline"
              disabled={form.formState.isSubmitting}
              onClick={onCancel}
            >
              Cancel
            </Button>
          ) : null}
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {endpointId ? "Save changes" : "Create endpoint"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

function EventTypePicker({
  error,
  loading,
  eventTypes,
  query,
  onQueryChange,
  selected,
  onChange,
}: {
  error: unknown;
  loading: boolean;
  eventTypes: { name: string; description: string }[];
  query: string;
  onQueryChange: (value: string) => void;
  selected: string[];
  onChange: (value: string[]) => void;
}) {
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = needle
      ? eventTypes.filter(
          (eventType) =>
            eventType.name.toLowerCase().includes(needle) ||
            eventType.description.toLowerCase().includes(needle)
        )
      : eventTypes;
    return [...filtered].sort((a, b) => {
      const aChecked = selected.includes(a.name);
      const bChecked = selected.includes(b.name);
      if (aChecked === bChecked) {
        return 0;
      }
      return aChecked ? -1 : 1;
    });
  }, [eventTypes, query, selected]);

  return (
    <FormItem>
      <FormLabel>Event types</FormLabel>
      <FormDescription>
        {selected.length === 0
          ? "Leave every box unchecked to receive all event types."
          : `${selected.length} event type${selected.length === 1 ? "" : "s"} selected.`}
      </FormDescription>
      {error ? <ErrorAlert error={error} /> : null}
      {loading ? (
        <div className="rounded-lg border">
          <TableSkeleton rows={3} cols={1} />
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <div className="relative border-b">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Search event types"
              aria-label="Search event types"
              className="h-10 rounded-none border-0 pl-9 shadow-none focus-visible:ring-0"
            />
          </div>
          <div className="relative max-h-64 overflow-y-auto p-1">
            {visible.map((eventType) => {
              const checked = selected.includes(eventType.name);
              return (
                <FormItem key={eventType.name} className="rounded-md hover:bg-muted/60">
                  <FormLabel className="flex w-full cursor-pointer items-start gap-3 px-2.5 py-2 font-normal">
                    <FormControl>
                      <Checkbox
                        className="mt-0.5"
                        checked={checked}
                        onCheckedChange={(value) => {
                          onChange(
                            value
                              ? [...selected, eventType.name]
                              : selected.filter((name) => name !== eventType.name)
                          );
                        }}
                      />
                    </FormControl>
                    <span className="min-w-0 space-y-0.5">
                      <span className="block font-mono text-[13px]">
                        {eventType.name}
                      </span>
                      {eventType.description &&
                      eventType.description !== eventType.name ? (
                        <span className="line-clamp-2 block text-xs font-normal text-muted-foreground">
                          {eventType.description}
                        </span>
                      ) : null}
                    </span>
                  </FormLabel>
                </FormItem>
              );
            })}
            {eventTypes.length === 0 ? (
              <p className="px-2 py-3 text-sm text-muted-foreground">
                No event types are configured in this environment.
              </p>
            ) : null}
            {eventTypes.length > 0 && visible.length === 0 ? (
              <p className="px-2 py-3 text-sm text-muted-foreground">
                No event types match.
              </p>
            ) : null}
          </div>
        </div>
      )}
      <FormMessage />
    </FormItem>
  );
}

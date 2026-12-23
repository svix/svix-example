# Custom application portal

This is a from-scratch [Application Portal](https://docs.svix.com/app-portal) built with `svix-react` hooks and the Svix API. It lives under `/dashboard/advanced/custom-portal`.

The iframe portal at `/dashboard/webhooks`, this custom portal, and the simple hooks page all talk to the same Svix application.

## Code structure

Pages under `src/pages/dashboard/advanced/custom-portal` are thin Next.js routes. Each page renders a component from this folder and wraps it with the custom portal layout.

```
src/pages/dashboard/advanced/custom-portal
src/components/custom-portal
```

`layout.tsx` fetches an App Portal access token from `/api/provider/app-portal`. That token is passed to `SvixProvider` with the signed-in username as `appId`. After that, the UI talks to Svix from the browser.

```tsx
<SvixProvider appId={username} token={token} options={SVIX_OPTIONS}>
  {children}
</SvixProvider>
```

Feature screens live in files such as `endpoints-list.tsx`, `endpoint-detail.tsx`, `messages-list.tsx`, `message-detail.tsx`, and `event-catalog.tsx`. Shared components live in `ui/`.

## What it includes

**Endpoints.** List, create, edit, and delete endpoints. Endpoint detail shows configuration, the signing secret, delivery stats, and message attempts. The Testing tab can send an example payload.

**Message logs.** List messages sent to the application, open a message to see its payload and delivery attempts, and resend an attempt.

**Event catalog.** Browse event types with their descriptions and schemas.

This is a demo application. It does not cover every feature supported by the Svix API or the Svix Application Portal. Its purpose is to demonstrate how to use `svix-react` and the Svix API to build a webhooks management UI from scratch.

## Simple hooks example

`src/pages/dashboard/advanced/svix-react-example.tsx` is a smaller page that only lists messages with `useMessages`. The custom portal and that page share the same intro banner, with tabs to switch between **Full-featured** and **Simple**.

## Libraries used

- [`svix-react`](https://www.npmjs.com/package/svix-react) for portal data hooks such as `useEndpoints`, `useMessages`, and `useEventTypes`
- [`svix`](https://www.npmjs.com/package/svix) for API calls the hooks do not cover
- [shadcn](https://ui.shadcn.com) as the component library
- [React Hook Form](https://react-hook-form.com) with [Zod](https://zod.dev) for forms
- [TanStack Query](https://tanstack.com/query) for additional queries and state management
- [Lucide](https://lucide.dev) for icons

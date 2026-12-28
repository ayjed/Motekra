# Consent and GA4 regression checks

These checks support [issue #17](https://github.com/ayjed/Motekra/issues/17). Keep the
[production verification log](https://github.com/ayjed/Motekra/blob/main/docs/ga4-verification.md)
as the record of operator observations. A stubbed browser run cannot establish delivery to GA4.

## Local production build

Use the Node and pnpm versions in the README and the installed Chrome channel.
Run `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm typecheck`, `pnpm lint`
and `pnpm build:production`. Start the resulting build with
`pnpm start --hostname 127.0.0.1 --port 3000`. In a second terminal, run
`pnpm test:analytics`. To target another controlled build, set
`PLAYWRIGHT_BASE_URL` to that origin. The suite blocks service workers,
intercepts the Google tag and analytics requests, and mocks or blocks
`/api/contact` before navigation. Never remove interception to test a real form.

- With no choice or a rejection, check for zero tag requests. After opt-in, check
  consent ordering, advertising denial and one page view per route on desktop
  and at a mobile viewport. Revisiting a route counts again.
- Keep approved campaign values in the sanitized page location. Exclude free text,
  sensitive queries, fragments and encoded personal data. Do not put visitor
  information into campaign tags.
- Withdraw from the footer, then check the current tab, a second tab and a reload.
  If the browser rejects writing a denial, the client tries to remove the old grant.
  If both operations fail, the current document blocks analytics and skips the
  automatic reload. The browser can still retain an older preference. Clear that
  site's storage before revisiting in this exceptional case.
- A lead requires consent and a confirmed HTTP 200 with a valid successful reply.
  Failed, pending, malformed and declined cases must not create conversions.
  A tag failure must never turn confirmed delivery into a request to resubmit.

## Check the tag before deployment

A mock script tests application commands. The loaded tag can also send an
automatic page view before destination configuration takes effect. Keep
`send_page_view: false` and the sanitized location and referrer in the global
defaults before the consent update, as well as in destination configuration.

Use an isolated browser context with service workers blocked. Intercept all
requests before navigation. Allow only the local build, mock contact delivery,
and fulfill the tag script from the public static script without forwarding
any page URL, cookies or visitor data. Fulfill collection requests locally
without forwarding them. Block all other external requests.

1. Start without consent at `/contact?utm_source=sample&name=Canary&token=TestOnly`.
   Confirm no tag request until acceptance.
2. Accept, submit a synthetic inquiry to the mock, and follow an internal
   link. Repeat a full page load with stored consent. Inspect the intercepted
   query strings and request bodies, including batched events.
3. Require one page view per navigation, only the safe campaign value on
   the landing URL, and one lead after acceptance by the mock. Reject any
   raw name, token, form field or reference in any event, including automatic
   events. Retain only sanitized counts. Do not send test events to production.

## Post-deployment verification

1. Record the deployed revision, UTC time, browser, device and hostname. In a
   clean profile, check the Network and Console panels before choosing, after
   declining and after a reload. Inspect tag loads and collection requests,
   including regional endpoints. Repeat on a physical mobile device.
2. In a separate consented session, confirm the intended GA4 web stream.
   Check that automatic history-based page views are disabled for the stream.
   [Google's page-view guide](https://developers.google.com/analytics/devguides/collection/ga4/views)
   explains why manual tracking and Enhanced Measurement can double count.
   Confirm the stream's automatic form interactions do not create extra conversions.
3. Compare one controlled journey through Home, Work, About, Services, Contact
   and back to Work with the browser requests and
   [GA4 DebugView](https://support.google.com/analytics/answer/7201382) or Realtime.
   Confirm one view per navigation and a safe campaign value on the landing page.
   Revoke in another tab and verify no further tracking after the reload.
4. Verify a single `generate_lead` against a genuine authorized successful
   inquiry or an isolated test property and test inbox. Use local mocks for
   negative cases. Never create a fake production lead. Confirm the event has
   only the approved category and label, with no form inputs or references.
5. Record sanitized expected and observed counts, errors, exceptions and retest
   outcomes in the production log. Omit client IDs, contact details, cookies,
   raw traces and private property screenshots. Leave the issue open if evidence
   is missing or duplicated events remain.

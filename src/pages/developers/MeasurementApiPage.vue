<script setup lang="ts">
/**
 * Public reference for the partner Measurement API at `/developers/measurement-api`.
 *
 * Partner shops integrate from this page, so it covers everything a partner
 * calls and leaves out the admin endpoints that only Itta staff use.
 */
import LegalLayout from '@/components/legal/LegalLayout.vue';
import type { LegalSection } from '@/data/legal-entity';

const UPDATED = '30 November 2026';
const BASE_URL = 'https://api.itta.ng/api';

const sections: LegalSection[] = [
  { id: 'overview', title: 'Overview' },
  { id: 'access', title: 'Getting access' },
  { id: 'scopes', title: 'Scopes' },
  { id: 'linking', title: 'Linking a shopper' },
  { id: 'auth', title: 'Authenticating calls' },
  { id: 'sizes', title: 'Standard sizes' },
  { id: 'fit', title: 'Fit against your chart' },
  { id: 'confidence', title: 'Confidence' },
  { id: 'measurements', title: 'Exact measurements' },
  { id: 'unlink', title: 'Ending a link' },
  { id: 'errors', title: 'Errors' },
  { id: 'limits', title: 'Rate limits' },
  { id: 'shopper', title: 'What the shopper controls' },
];
</script>

<template>
  <LegalLayout
    title="Measurement API"
    date-label="Updated"
    :effective="UPDATED"
    scope="Version 1, for partner shops"
    :sections="sections"
  >
    <section id="overview">
      <h2>Overview</h2>
      <p>
        The Measurement API lets a partner shop size a shopper from the body measurements they keep
        on Itta. The shopper links your shop with a one-time code, and from then on your server can
        ask Itta for their size on any product, against your own size chart. You never see more than
        the shopper agreed to share.
      </p>
      <p>Every call is server to server over HTTPS and returns JSON in Itta's standard envelope:</p>
      <pre
        v-pre
      ><code>{ "status": "success", "message": "OK", "code": 200, "data": { … } }</code></pre>
      <p>
        Base URL: <code>{{ BASE_URL }}</code
        >. Every path below is relative to it.
      </p>
    </section>

    <section id="access">
      <h2>Getting access</h2>
      <p>
        Itta issues partner credentials to approved shops: a <code>clientId</code> and a
        <code>clientSecret</code>, together with the scopes your shop may request. The secret is
        shown once when it is issued. Keep it on your server and never ship it to a browser or an
        app. Itta can rotate it at any time, and the old secret stops working at once.
      </p>
    </section>

    <section id="scopes">
      <h2>Scopes</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Scope</th>
              <th>What you get</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>sizes</code></td>
              <td>
                Standard sizes on Itta's generic charts, and fits against your own size charts.
                Never the raw numbers.
              </td>
            </tr>
            <tr>
              <td><code>measurements</code></td>
              <td>Every saved body measurement, with estimate flags, for made-to-measure shops.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        A link holds the scopes the shopper chose, capped by the scopes your shop was approved for.
        Shoppers share sizes by default and opt in to exact measurements.
      </p>
    </section>

    <section id="linking">
      <h2>Linking a shopper</h2>
      <ol>
        <li>
          In the Itta app the shopper taps <strong>Connect a shop</strong>, chooses what to share
          and gets a code such as <code>ITM-7K4Q-2XWD</code>. It works once, for 15 minutes.
        </li>
        <li>They paste the code into a field on your site, for example in their size settings.</li>
        <li>Your server redeems it:</li>
      </ol>
      <pre v-pre><code>POST /partner/v1/links
Authorization: Basic base64(clientId:clientSecret)
Content-Type: application/json

{ "code": "ITM-7K4Q-2XWD", "externalRef": "your-user-123" }</code></pre>
      <p>
        <code>externalRef</code> is optional: your own id for the shopper, echoed back so you can
        match the link to your account. The response is <code>201</code>:
      </p>
      <pre v-pre><code>{
  "data": {
    "grantId": "…",
    "accessToken": "itmg_…",
    "scopes": ["sizes"],
    "externalRef": "your-user-123",
    "linkedAt": "2026-11-30T10:00:00.000Z"
  }
}</code></pre>
      <p>
        Store <code>accessToken</code> against the shopper. It is shown once. Linking the same
        shopper again replaces the earlier link and its token.
      </p>
    </section>

    <section id="auth">
      <h2>Authenticating calls</h2>
      <p>Every call about a shopper sends your credentials and that shopper's token:</p>
      <pre v-pre><code>Authorization: Basic base64(clientId:clientSecret)
X-Itta-Grant: itmg_…</code></pre>
      <p>
        By default Itta reads the shopper's default profile, so the answers follow them when they
        update it. A shopper can instead pin one profile to your shop. Each response carries
        <code>profileUpdatedAt</code> so you can tell when the measurements behind it changed.
      </p>
    </section>

    <section id="sizes">
      <h2>Standard sizes</h2>
      <pre v-pre><code>GET /partner/v1/user/sizes?categories=top,dress&amp;fit=womens</code></pre>
      <p>Requires <code>sizes</code>. Both parameters are optional:</p>
      <ul>
        <li>
          <code>categories</code>: a comma list of <code>top</code>, <code>trousers</code>,
          <code>dress</code>, <code>skirt</code>, <code>shoe</code> and <code>hat</code>. All of
          them when omitted.
        </li>
        <li>
          <code>fit</code>: <code>womens</code> or <code>mens</code>. Both when omitted, since Itta
          does not use the shopper's gender.
        </li>
      </ul>
      <p>
        <code>data.sizes</code> is a list of results, each with a <code>fit</code> and the fields
        described under <a href="#fit">Fit against your chart</a>. Clothing comes on an
        international letter chart (<code>INT</code>), shoes in <code>EU</code>, <code>UK</code> and
        <code>US</code>.
      </p>
    </section>

    <section id="fit">
      <h2>Fit against your chart</h2>
      <p>
        Send the size chart of the product the shopper is looking at, and Itta picks the row that
        fits them. Requires <code>sizes</code>.
      </p>
      <pre v-pre><code>POST /partner/v1/user/fit

{
  "category": "dress",
  "unit": "cm",
  "system": "UK",
  "rows": [
    { "label": "10", "ranges": { "bust": [84, 88], "waist": [66, 70], "hip": [92, 96] } },
    { "label": "12", "ranges": { "bust": [89, 93], "waist": [71, 75], "hip": [97, 101] } }
  ]
}</code></pre>
      <ul>
        <li><code>category</code> is required: one of the categories above.</li>
        <li>
          <code>unit</code> is <code>cm</code> (default) or <code>in</code>. <code>system</code> is
          your label for the chart, up to 40 characters.
        </li>
        <li>
          <code>rows</code> holds 1 to 60 sizes. Each <code>ranges</code> maps a measurement zone to
          <code>[min, max]</code>.
        </li>
      </ul>
      <p>The result:</p>
      <pre v-pre><code>{
  "category": "dress",
  "system": "UK",
  "size": "12",
  "alternates": ["10"],
  "confidence": "medium",
  "note": "Between 10 and 12: 12 for the best fit, 10 if you prefer it closer at the bust",
  "basis": { "zones": ["bust", "waist", "hip"], "missingZones": [], "estimatedZones": [] }
}</code></pre>
      <p>
        <code>note</code> is written for shoppers, so you can show it as it is. <code>size</code> is
        <code>null</code> when none of the zones that drive the category are measured.
      </p>
      <h3>Zones that drive each category</h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Zones</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>top</code></td>
              <td>bust, waist</td>
            </tr>
            <tr>
              <td><code>trousers</code>, <code>skirt</code></td>
              <td>waist, hip</td>
            </tr>
            <tr>
              <td><code>dress</code></td>
              <td>bust, waist, hip</td>
            </tr>
            <tr>
              <td><code>shoe</code></td>
              <td>foot-length</td>
            </tr>
            <tr>
              <td><code>hat</code></td>
              <td>head-circumference</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        A chart may use any zone Itta records: <code>neck</code>, <code>shoulder</code>,
        <code>across-chest</code>, <code>across-back</code>, <code>bust</code>,
        <code>underbust</code>, <code>waist</code>, <code>hip</code>, <code>back-length</code>,
        <code>front-length</code>, <code>sleeve</code>, <code>upper-arm</code>,
        <code>forearm</code>, <code>wrist</code>, <code>hand-length</code>,
        <code>hand-circumference</code>, <code>outseam</code>, <code>inseam</code>,
        <code>rise</code>, <code>thigh</code>, <code>knee</code>, <code>lower-leg-length</code>,
        <code>calf</code>, <code>ankle</code>, <code>foot-length</code> and
        <code>head-circumference</code>.
      </p>
    </section>

    <section id="confidence">
      <h2>Confidence</h2>
      <ul>
        <li>
          <strong>high</strong>: every driving zone was tape-measured and sits inside one row.
        </li>
        <li>
          <strong>medium</strong>: the zones point to different rows, fall between rows, or were
          estimated with high confidence.
        </li>
        <li>
          <strong>low</strong>: a zone is missing, was a low-confidence estimate, or falls off the
          chart.
        </li>
      </ul>
    </section>

    <section id="measurements">
      <h2>Exact measurements</h2>
      <pre v-pre><code>GET /partner/v1/user/measurements</code></pre>
      <p>
        Requires <code>measurements</code>. Returns the shopper's saved values grouped by body
        region, with what is missing and what was estimated:
      </p>
      <pre v-pre><code>{
  "unit": "cm",
  "completion": 15,
  "source": "live",
  "capturedAt": "2026-11-21T07:30:32.553Z",
  "zones": [
    { "category": "torso", "values": { "bust": 91, "waist": 73, "hip": 99 } },
    { "category": "legs", "values": { "inseam": 78 } }
  ],
  "missingZones": ["neck", "shoulder", "…"],
  "estimatedZones": ["hip"],
  "estimatedConfidence": { "hip": "high" }
}</code></pre>
      <p>
        Values are in centimetres and <code>completion</code> is the percentage of zones measured.
        <code>unit</code> is the shopper's preferred display unit. Regions are <code>torso</code>,
        <code>arms</code>, <code>legs</code> and <code>head</code>. The name the shopper gave the
        profile is never shared.
      </p>
    </section>

    <section id="unlink">
      <h2>Ending a link</h2>
      <pre v-pre><code>DELETE /partner/v1/links/current
Authorization: Basic base64(clientId:clientSecret)
X-Itta-Grant: itmg_…</code></pre>
      <p>
        Call this when a shopper unlinks on your side or closes their account. The token stops
        working at once.
      </p>
    </section>

    <section id="errors">
      <h2>Errors</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Status</th>
              <th>Meaning</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>401</code></td>
              <td>
                Bad credentials, or the token is missing, revoked or belongs to another partner.
                Treat a <code>401</code> on a stored token as an unlink.
              </td>
            </tr>
            <tr>
              <td><code>403</code></td>
              <td>Your shop is suspended, or the link does not include the scope you called.</td>
            </tr>
            <tr>
              <td><code>404</code></td>
              <td>The shopper has no measurement profile.</td>
            </tr>
            <tr>
              <td><code>422</code></td>
              <td>An invalid or expired code, an unknown category or fit, or a malformed chart.</td>
            </tr>
            <tr>
              <td><code>429</code></td>
              <td>Too many requests. Back off and retry.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section id="limits">
      <h2>Rate limits</h2>
      <p>
        Limits apply per IP address: 600 requests a minute across the partner API, and 30 code
        redemptions a minute.
      </p>
    </section>

    <section id="shopper">
      <h2>What the shopper controls</h2>
      <ul>
        <li>What they share: sizes only, or sizes and exact measurements.</li>
        <li>Which profile you read: their default, or one they pinned.</li>
        <li>
          Disconnecting: shoppers see every linked shop in the app and can disconnect one at any
          time. Its token stops working at once.
        </li>
      </ul>
      <p class="note">
        Itta logs every read a partner makes. Ask only for what the shopper is looking at, and drop
        a token as soon as you get a <code>401</code> for it.
      </p>
    </section>
  </LegalLayout>
</template>

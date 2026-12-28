import { site } from "../config/site";

/**
 * Sends a website enquiry to the Operations Portal (Google Apps Script web app),
 * where it appears on the "Web Queries" page.
 * The portal must have the `webQuery` action — see apps-script/WEB_QUERIES_SETUP.md.
 */
export async function sendToPortal(enquiry) {
  // A plain-text body keeps this a "simple" request, so the browser sends it
  // straight to Apps Script without a CORS pre-check (which Apps Script cannot answer).
  const res = await fetch(site.portal.url, {
    method: "POST",
    body: JSON.stringify({ action: "webQuery", payload: enquiry }),
    redirect: "follow",
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Portal error ${res.status}`);
  const data = await res.json();
  if (!data?.ok) throw new Error(data?.error || "The portal did not accept the enquiry.");
  return data;
}

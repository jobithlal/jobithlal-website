/**
 * First-touch attribution for enquiries, kept in sessionStorage (this tab's visit only).
 * Stores the first page of the visit, the referring host and any utm_* tags — no personal data.
 * It is sent with the contact form and saved on the enquiry so the admin can see which
 * landing pages produce enquiries. It is never sent to analytics.
 */
export type Attribution = { landingPage: string; referrer: string; utmSource: string; utmMedium: string; utmCampaign: string };

const KEY = "jl_attribution";
const clip = (v: string | null | undefined, n = 120) => (v ?? "").trim().slice(0, n);

export function captureAttribution() {
  try {
    if (sessionStorage.getItem(KEY)) return;
    const url = new URL(window.location.href);
    let referrer = "";
    if (document.referrer) {
      const r = new URL(document.referrer);
      if (r.host !== url.host) referrer = r.host;
    }
    const a: Attribution = {
      landingPage: clip(url.pathname, 300),
      referrer: clip(referrer),
      utmSource: clip(url.searchParams.get("utm_source")),
      utmMedium: clip(url.searchParams.get("utm_medium")),
      utmCampaign: clip(url.searchParams.get("utm_campaign")),
    };
    sessionStorage.setItem(KEY, JSON.stringify(a));
  } catch {
    /* storage blocked — attribution is optional */
  }
}

export function readAttribution(): Partial<Attribution> {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Partial<Attribution>;
  } catch {
    return {};
  }
}

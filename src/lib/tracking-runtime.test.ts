import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  GA_MEASUREMENT_ID, ensureGtag, ensureFbqStub, trackPageView, createEventOnceGuard,
} from "./tracking-runtime";
import { track } from "./analytics";
import { SHIPPING_DETAILS } from "./product-schema";

beforeEach(() => {
  const mock = { location: { pathname: "/offer/test" } };
  Object.defineProperty(globalThis, "window", { configurable: true, value: mock });
});

function commands() {
  return (window.dataLayer ?? []).filter((v) => v && typeof v === "object" && "0" in v)
    .map((v) => Array.from(v as ArrayLike<unknown>));
}

test("delivery schema expresses 24–72 hours, not the old 2–5 days", () => {
  assert.deepEqual(SHIPPING_DETAILS.deliveryTime.transitTime, {
    "@type": "QuantitativeValue", minValue: 24, maxValue: 72, unitCode: "HUR",
  });
  assert.equal(SHIPPING_DETAILS.deliveryTime.handlingTime.maxValue, 0);
});

test("configure once, disable automatic page views, emit one view per navigation", () => {
  ensureGtag();
  ensureGtag();
  trackPageView("/offer/test");
  trackPageView("/offer/test");
  trackPageView("/shop");
  trackPageView("/offer/test");
  const config = commands().filter((c) => c[0] === "config");
  assert.equal(config.length, 1);
  assert.equal(config[0]?.[1], GA_MEASUREMENT_ID);
  assert.deepEqual(config[0]?.[2], { send_page_view: false });
  assert.deepEqual(commands().filter((c) => c[1] === "page_view").map((c) => c[2]), [
    { page_path: "/offer/test" }, { page_path: "/shop" }, { page_path: "/offer/test" },
  ]);
});

test("landing commerce event follows config and waits for Meta init", () => {
  track("view_item", { items: [{ item_id: "landing-product" }], currency: "DZD" });
  const calls = commands();
  assert.equal(calls[1]?.[0], "config");
  assert.equal(calls[2]?.[1], "view_item");
  assert.equal(window.fbq?.queue?.length, 0);
  assert.equal(window.__storeMetaPixel?.pendingEvents?.length, 1);
  window.fbq?.("init", "settings-pixel");
  const queue = window.fbq?.queue as unknown[][];
  assert.equal(queue[0]?.[0], "init");
  assert.equal(queue[1]?.[1], "ViewContent");
  assert.equal(window.__storeMetaPixel?.pendingEvents?.length, 0);
});

test("Meta and purchase duplicate protection retains the transaction event ID", () => {
  ensureFbqStub();
  window.fbq?.("init", "settings-pixel");
  window.fbq?.("init", "settings-pixel");
  const payload = { transaction_id: "test-order-unique", value: 2100, currency: "DZD" };
  track("purchase", payload);
  track("purchase", payload);
  assert.equal(commands().filter((c) => c[1] === "purchase").length, 1);
  const queue = window.fbq?.queue as unknown[][];
  assert.equal(queue.filter((c) => c[0] === "init").length, 1);
  const purchase = queue.filter((c) => c[1] === "Purchase");
  assert.equal(purchase.length, 1);
  assert.deepEqual(purchase[0]?.[3], { eventID: "test-order-unique" });
});

test("offer view_item is claimed once per product despite re-renders", () => {
  const claim = createEventOnceGuard();
  assert.equal(claim("view_item", "p1"), true);
  assert.equal(claim("view_item", "p1"), false);
  assert.equal(claim("view_item", "p2"), true);
});

test("offer begin_checkout is claimed on only the first form interaction", () => {
  const claim = createEventOnceGuard();
  claim("view_item", "p1");
  assert.equal(claim("begin_checkout", "p1"), true);
  assert.equal(claim("begin_checkout", "p1"), false);
});

test("admin routes never initialize or emit Google or Meta tracking", () => {
  for (const pathname of ["/admin", "/admin/login", "/admin/settings"]) {
    window.location.pathname = pathname;
    ensureGtag();
    ensureFbqStub();
    trackPageView(pathname);
    track("view_item", { value: 1 });
    assert.equal(window.dataLayer, undefined);
    assert.equal(window.fbq, undefined);
    assert.equal(window.gtag, undefined);
  }
});

test("events remain blocked after entering admin from an initialized storefront", () => {
  ensureGtag();
  ensureFbqStub();
  window.fbq?.("init", "settings-pixel");
  const before = commands().length;
  window.location.pathname = "/admin/settings";
  trackPageView("/admin/settings");
  track("purchase", { transaction_id: "blocked-admin-order" });
  window.fbq?.("track", "PageView");
  assert.equal(commands().length, before);
  assert.equal(window.fbq?.queue?.length, 1);
});
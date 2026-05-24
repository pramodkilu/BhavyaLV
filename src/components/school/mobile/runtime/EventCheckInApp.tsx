import { useMemo, useState } from "react";
import { BarChart3, CheckCircle2, ListChecks, QrCode, RefreshCw, Search, ShieldCheck, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { rhythmBlazeImportSummary, rhythmBlazeTicketOrders, rhythmBlazeVisibleTicketCount, type TicketOrder } from "@/data/rhythmBlazeTickets";
import { MobileChrome } from "@/components/school/mobile/runtime/MobileChrome";
import { AppMetric, AppRow, HeroCard, StatusPill, type MobileTab } from "@/components/school/mobile/runtime/MobilePrimitives";

const tabs: MobileTab[] = [
  { id: "scan", label: "Scan", icon: QrCode },
  { id: "guests", label: "Guests", icon: ListChecks },
  { id: "admin", label: "Admin", icon: BarChart3 },
  { id: "sync", label: "Sync", icon: RefreshCw },
];

const websiteConnectors = [
  {
    name: "Eventbrite",
    meta: "QR scan, manual lookup, role-based check-in",
    status: "Mapped",
  },
  {
    name: "Ticket Tailor",
    meta: "Free check-in app pattern, barcode/QR workflow",
    status: "Ready",
  },
  {
    name: "Billetto",
    meta: "Guest list, scanner terminals, door counts",
    status: "Ready",
  },
];

const attendeeKey = (orderId: string, attendeeIndex: number) => `${orderId}-${attendeeIndex}`;

const orderSearchText = (order: TicketOrder) =>
  [order.paymentReference, order.parentName, order.emailMasked, order.phoneLast4, ...order.attendees].join(" ").toLowerCase();

export function EventCheckInApp({ initialTab }: { initialTab?: string }) {
  const validTabs = tabs.map((item) => item.id);
  const [tab, setTab] = useState(validTabs.includes(initialTab ?? "") ? initialTab ?? "scan" : "scan");
  const [query, setQuery] = useState("");
  const [checkedIn, setCheckedIn] = useState<string[]>([
    attendeeKey("rb-001", 0),
    attendeeKey("rb-002", 0),
    attendeeKey("rb-002", 1),
  ]);
  const [lastScan, setLastScan] = useState("2605211404255733");
  const [offlineMode, setOfflineMode] = useState(false);
  const [syncCount, setSyncCount] = useState(3);

  const visibleCheckedIn = checkedIn.length;
  const progress = Math.round((visibleCheckedIn / rhythmBlazeVisibleTicketCount) * 100);

  const filteredOrders = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return rhythmBlazeTicketOrders;
    return rhythmBlazeTicketOrders.filter((order) => orderSearchText(order).includes(normalizedQuery));
  }, [query]);

  const checkInAttendee = (order: TicketOrder, attendeeIndex: number) => {
    const key = attendeeKey(order.id, attendeeIndex);
    if (checkedIn.includes(key)) {
      toast.warning("Already checked in");
      setLastScan(order.paymentReference);
      return;
    }
    setCheckedIn((items) => [...items, key]);
    setLastScan(order.paymentReference);
    toast.success(`${order.attendees[attendeeIndex]} checked in`);
  };

  const scanNextMatch = () => {
    const normalizedQuery = query.trim().toLowerCase();
    const match =
      rhythmBlazeTicketOrders.find((order) => normalizedQuery && orderSearchText(order).includes(normalizedQuery)) ??
      rhythmBlazeTicketOrders.find((order) => order.attendees.some((_, index) => !checkedIn.includes(attendeeKey(order.id, index))));

    if (!match) {
      toast.error("No matching paid ticket");
      return;
    }

    const nextAttendeeIndex = match.attendees.findIndex((_, index) => !checkedIn.includes(attendeeKey(match.id, index)));
    if (nextAttendeeIndex === -1) {
      toast.warning("Duplicate scan blocked");
      setLastScan(match.paymentReference);
      return;
    }

    checkInAttendee(match, nextAttendeeIndex);
  };

  const toggleOfflineMode = () => {
    setOfflineMode((value) => !value);
    toast.info(offlineMode ? "Live sync resumed" : "Offline queue enabled");
  };

  return (
    <MobileChrome
      title="Event Check-in"
      tabs={tabs}
      activeTab={tab}
      onTabChange={setTab}
      onBack={() => setTab("scan")}
      onBell={() => {
        setTab("admin");
        toast.info("Admin pulse opened");
      }}
    >
      {tab === "scan" ? (
        <div className="space-y-4">
          <HeroCard
            eyebrow={rhythmBlazeImportSummary.eventName}
            title="Live door check-in"
            label="Visible sample"
            value={`${visibleCheckedIn} / ${rhythmBlazeVisibleTicketCount} in`}
            progress={progress}
          />
          <div className="grid grid-cols-3 gap-2">
            <AppMetric label="Orders" value={String(rhythmBlazeImportSummary.orders)} />
            <AppMetric label="Tickets" value={String(rhythmBlazeImportSummary.tickets)} />
            <AppMetric label="Paid" value="100%" />
          </div>
          <div className="rounded-2xl bg-white p-3 shadow-sm">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3">
              <Search className="size-4 text-slate-400" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-11 border-0 bg-transparent px-0 font-semibold shadow-none focus-visible:ring-0"
                placeholder="Name, ref, phone"
              />
            </div>
            <Button className="mt-3 w-full bg-violet-700 hover:bg-violet-800" onClick={scanNextMatch}>
              <QrCode className="mr-2 size-4" />
              Simulate scan
            </Button>
          </div>
          <AppRow title="Last scan" meta={lastScan} status={offlineMode ? "Queued" : "Synced"} tone={offlineMode ? "orange" : "green"} />
          <AppRow title="Door mode" meta="Works with camera scan or manual lookup" status={offlineMode ? "Offline" : "Live"} tone={offlineMode ? "orange" : "green"} action={toggleOfflineMode} />
        </div>
      ) : null}

      {tab === "guests" ? (
        <div className="space-y-3">
          <HeroCard eyebrow="Guest list" title="Paid attendees" label="Matches" value={String(filteredOrders.length)} progress={progress} />
          {filteredOrders.slice(0, 8).map((order) => (
            <div key={order.id} className="rounded-2xl bg-white p-3 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-black text-slate-950">{order.parentName}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                    {order.paymentReference} · {order.tickets} tickets · {order.emailMasked}
                  </p>
                </div>
                <StatusPill tone={order.ticketSent ? "green" : "orange"}>{order.ticketSent ? "Sent" : "Door"}</StatusPill>
              </div>
              <div className="mt-3 space-y-2">
                {order.attendees.map((attendee, attendeeIndex) => {
                  const key = attendeeKey(order.id, attendeeIndex);
                  const isCheckedIn = checkedIn.includes(key);
                  return (
                    <button
                      key={key}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-black transition ${
                        isCheckedIn ? "bg-emerald-50 text-emerald-800" : "bg-slate-50 text-slate-700 hover:bg-violet-50"
                      }`}
                      type="button"
                      onClick={() => checkInAttendee(order, attendeeIndex)}
                    >
                      <span>{attendee}</span>
                      <span>{isCheckedIn ? "In" : "Check in"}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {tab === "admin" ? (
        <div className="space-y-4">
          <HeroCard eyebrow="Admin pulse" title="RhythmBlaze door" label="Revenue" value={`SEK ${rhythmBlazeImportSummary.amountSek.toLocaleString("sv-SE")}`} progress={progress} />
          <div className="grid grid-cols-3 gap-2">
            <AppMetric label="Checked" value={String(visibleCheckedIn)} />
            <AppMetric label="Left" value={String(rhythmBlazeVisibleTicketCount - visibleCheckedIn)} />
            <AppMetric label="Queue" value={String(syncCount)} />
          </div>
          <AppRow title="Door staff" meta="Scan and manual lookup only" status="Role" />
          <AppRow title="Admin" meta="Guest edits, refunds, resend tickets" status="Role" tone="orange" />
          <AppRow title="Super admin" meta="All events, imports, connector settings" status="Role" tone="green" />
          <Button
            className="w-full bg-slate-950 hover:bg-slate-800"
            onClick={() => {
              setSyncCount(0);
              toast.success("Queued scans synced");
            }}
          >
            <UserCheck className="mr-2 size-4" />
            Sync door queue
          </Button>
        </div>
      ) : null}

      {tab === "sync" ? (
        <div className="space-y-4">
          <HeroCard eyebrow="Event websites" title="Connector map" label="Source" value="Excel + APIs" progress={82} />
          {websiteConnectors.map((connector) => (
            <AppRow key={connector.name} title={connector.name} meta={connector.meta} status={connector.status} tone={connector.status === "Mapped" ? "green" : "blue"} />
          ))}
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-black text-slate-950">
              <ShieldCheck className="size-4 text-emerald-600" />
              Audit trail
            </div>
            <p className="mt-2 text-xs font-semibold leading-5 text-slate-500">
              Every scan stores ticket reference, staff user, device, timestamp, and duplicate-block result for admin review.
            </p>
            <Progress value={82} className="mt-3 h-2 bg-slate-100 [&>div]:bg-emerald-600" />
          </div>
        </div>
      ) : null}
    </MobileChrome>
  );
}

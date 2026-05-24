import { useMemo, useState } from "react";
import { BarChart3, CheckCircle2, FileSpreadsheet, Globe2, QrCode, Search, ShieldCheck, Upload, UserCheck, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SchoolShell } from "@/components/school/SchoolShell";
import { rhythmBlazeImportSummary, rhythmBlazeTicketOrders, rhythmBlazeVisibleTicketCount, type TicketOrder } from "@/data/rhythmBlazeTickets";

const attendeeKey = (orderId: string, attendeeIndex: number) => `${orderId}-${attendeeIndex}`;

const searchText = (order: TicketOrder) =>
  [order.paymentReference, order.parentName, order.emailMasked, order.phoneLast4, ...order.attendees].join(" ").toLowerCase();

const implementationSteps = [
  "Upload Excel/CSV ticket export from RhythmBlaze or another event website.",
  "Generate one secure check-in page per event with staff-only roles.",
  "Use camera QR scan when tickets exist, with manual name/ref lookup as backup.",
  "Sync every check-in with timestamp, staff user, device, and duplicate status.",
];

const roleCards = [
  {
    title: "Door Staff",
    icon: QrCode,
    detail: "Scan tickets, search names, and check guests in. No export or refund access.",
  },
  {
    title: "Admin",
    icon: UserCheck,
    detail: "Edit guest details, resend tickets, view door queue, and handle edge cases.",
  },
  {
    title: "Super Admin",
    icon: ShieldCheck,
    detail: "Create events, import exports, configure connectors, and review all audit logs.",
  },
];

export default function EventCheckInWeb() {
  const [query, setQuery] = useState("");
  const [checkedIn, setCheckedIn] = useState<string[]>([
    attendeeKey("rb-001", 0),
    attendeeKey("rb-002", 0),
    attendeeKey("rb-002", 1),
  ]);
  const [activeOrderId, setActiveOrderId] = useState("rb-002");

  const filteredOrders = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return rhythmBlazeTicketOrders;
    return rhythmBlazeTicketOrders.filter((order) => searchText(order).includes(normalizedQuery));
  }, [query]);

  const checkedCount = checkedIn.length;
  const remainingVisible = rhythmBlazeVisibleTicketCount - checkedCount;
  const checkInProgress = Math.round((checkedCount / rhythmBlazeVisibleTicketCount) * 100);
  const activeOrder = rhythmBlazeTicketOrders.find((order) => order.id === activeOrderId) ?? rhythmBlazeTicketOrders[0];

  const checkInAttendee = (order: TicketOrder, attendeeIndex: number) => {
    const key = attendeeKey(order.id, attendeeIndex);
    setActiveOrderId(order.id);
    if (checkedIn.includes(key)) {
      toast.warning(`${order.attendees[attendeeIndex]} is already checked in`);
      return;
    }
    setCheckedIn((items) => [...items, key]);
    toast.success(`${order.attendees[attendeeIndex]} checked in`);
  };

  const simulateScan = () => {
    const match =
      filteredOrders.find((order) => order.attendees.some((_, index) => !checkedIn.includes(attendeeKey(order.id, index)))) ??
      rhythmBlazeTicketOrders.find((order) => order.attendees.some((_, index) => !checkedIn.includes(attendeeKey(order.id, index))));

    if (!match) {
      toast.error("All visible sample guests are checked in");
      return;
    }

    const attendeeIndex = match.attendees.findIndex((_, index) => !checkedIn.includes(attendeeKey(match.id, index)));
    checkInAttendee(match, attendeeIndex);
  };

  return (
    <SchoolShell
      title="Event Check-in Web"
      description="A Lovable-friendly browser page for live event check-in, imports, admin review, and super-admin control before building a full mobile app."
    >
      <div className="space-y-6">
        <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm shadow-slate-200/70">
          <div className="grid gap-6 p-5 lg:grid-cols-[1.25fr_0.75fr] lg:p-7">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50">
                  Live web page
                </Badge>
                <Badge variant="outline" className="border-slate-200 text-slate-600">
                  Source: {rhythmBlazeImportSummary.sourceFile}
                </Badge>
              </div>
              <h2 className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-slate-950">
                Run the event door from a hosted page
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
                This version works as a responsive web page, so you can host it on Lovable, share a staff URL, and use
                phone browsers at the entrance. The native app/PWA can come later once the workflow is proven.
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Card className="border-slate-200 shadow-none">
                  <CardContent className="p-4">
                    <p className="text-xs font-semibold text-slate-500">Orders</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-950">{rhythmBlazeImportSummary.orders}</p>
                  </CardContent>
                </Card>
                <Card className="border-slate-200 shadow-none">
                  <CardContent className="p-4">
                    <p className="text-xs font-semibold text-slate-500">Paid tickets</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-950">{rhythmBlazeImportSummary.tickets}</p>
                  </CardContent>
                </Card>
                <Card className="border-slate-200 shadow-none">
                  <CardContent className="p-4">
                    <p className="text-xs font-semibold text-slate-500">Revenue</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-950">SEK {rhythmBlazeImportSummary.amountSek.toLocaleString("sv-SE")}</p>
                  </CardContent>
                </Card>
                <Card className="border-slate-200 shadow-none">
                  <CardContent className="p-4">
                    <p className="text-xs font-semibold text-slate-500">Checked in</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-950">{checkedCount} / {rhythmBlazeVisibleTicketCount}</p>
                  </CardContent>
                </Card>
              </div>
            </div>

            <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Door Progress</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-950">{checkInProgress}%</p>
                </div>
                <div className="grid size-12 place-items-center rounded-2xl bg-slate-950 text-white">
                  <BarChart3 className="size-5" />
                </div>
              </div>
              <Progress value={checkInProgress} className="mt-4 h-2 bg-white [&>div]:bg-emerald-600" />
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-2xl bg-white p-3">
                  <p className="font-semibold text-slate-950">{remainingVisible}</p>
                  <p className="text-xs text-slate-500">sample guests left</p>
                </div>
                <div className="rounded-2xl bg-white p-3">
                  <p className="font-semibold text-slate-950">Live sync</p>
                  <p className="text-xs text-slate-500">Supabase-ready</p>
                </div>
              </div>
              <Button
                className="mt-4 w-full rounded-full bg-emerald-700 font-semibold hover:bg-emerald-800"
                onClick={() => toast.success("Import workflow ready for Lovable/Supabase")}
              >
                <Upload className="mr-2 size-4" />
                Plan next import
              </Button>
            </div>
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-6">
            <Card className="border-slate-200 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <QrCode className="size-5 text-emerald-700" />
                  Check-in desk
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                  <Search className="size-4 text-slate-400" />
                  <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    className="h-12 border-0 bg-transparent px-0 font-semibold shadow-none focus-visible:ring-0"
                    placeholder="Search name, phone, email, or payment ref"
                  />
                </div>
                <Button className="w-full rounded-full bg-slate-950 font-semibold hover:bg-slate-800" onClick={simulateScan}>
                  <QrCode className="mr-2 size-4" />
                  Simulate QR scan
                </Button>
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Selected order</p>
                  <h3 className="mt-2 text-lg font-semibold text-slate-950">{activeOrder.parentName}</h3>
                  <p className="mt-1 text-sm text-slate-500">{activeOrder.paymentReference} · {activeOrder.tickets} tickets · phone ending {activeOrder.phoneLast4}</p>
                  <div className="mt-4 space-y-2">
                    {activeOrder.attendees.map((attendee, attendeeIndex) => {
                      const key = attendeeKey(activeOrder.id, attendeeIndex);
                      const isCheckedIn = checkedIn.includes(key);
                      return (
                        <button
                          key={key}
                          className={`flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left text-sm font-semibold transition ${
                            isCheckedIn ? "bg-emerald-50 text-emerald-800" : "bg-slate-50 text-slate-700 hover:bg-violet-50"
                          }`}
                          type="button"
                          onClick={() => checkInAttendee(activeOrder, attendeeIndex)}
                        >
                          <span>{attendee}</span>
                          <span>{isCheckedIn ? "Checked in" : "Check in"}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Globe2 className="size-5 text-blue-700" />
                  Hosting idea
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {implementationSteps.map((step, index) => (
                  <div key={step} className="flex gap-3 rounded-2xl bg-slate-50 p-3">
                    <div className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
                      {index + 1}
                    </div>
                    <p className="text-sm leading-5 text-slate-600">{step}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <UsersRound className="size-5 text-violet-700" />
                Guest list
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Buyer</TableHead>
                    <TableHead>Tickets</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order) => {
                    const orderCheckedCount = order.attendees.filter((_, index) => checkedIn.includes(attendeeKey(order.id, index))).length;
                    return (
                      <TableRow key={order.id}>
                        <TableCell>
                          <button className="text-left" type="button" onClick={() => setActiveOrderId(order.id)}>
                            <p className="font-semibold text-slate-950">{order.parentName}</p>
                            <p className="mt-1 text-xs text-slate-500">{order.paymentReference} · {order.emailMasked}</p>
                          </button>
                        </TableCell>
                        <TableCell className="font-semibold">{orderCheckedCount} / {order.attendees.length}</TableCell>
                        <TableCell>
                          <Badge className={orderCheckedCount === order.attendees.length ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-50" : "bg-orange-50 text-orange-700 hover:bg-orange-50"}>
                            {orderCheckedCount === order.attendees.length ? "Complete" : "Open"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm" onClick={() => setActiveOrderId(order.id)}>
                            Open
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {roleCards.map((role) => (
            <Card key={role.title} className="border-slate-200 shadow-sm">
              <CardContent className="p-5">
                <div className="grid size-11 place-items-center rounded-2xl bg-slate-950 text-white">
                  <role.icon className="size-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-950">{role.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{role.detail}</p>
              </CardContent>
            </Card>
          ))}
        </section>

        <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/70">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Session blueprint</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">What to build next in Lovable</h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                Start with this web page, connect it to Supabase tables for events, ticket orders, attendees, check-ins,
                and staff roles, then add camera QR scanning after the data model is stable.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" className="rounded-full" onClick={() => toast.info("Tables: events, ticket_orders, attendees, check_ins, event_staff")}>
                <FileSpreadsheet className="mr-2 size-4" />
                Data model
              </Button>
              <Button className="rounded-full bg-violet-700 hover:bg-violet-800" onClick={() => toast.success("Ready for Lovable web hosting")}>
                <CheckCircle2 className="mr-2 size-4" />
                Web-first plan
              </Button>
            </div>
          </div>
        </section>
      </div>
    </SchoolShell>
  );
}

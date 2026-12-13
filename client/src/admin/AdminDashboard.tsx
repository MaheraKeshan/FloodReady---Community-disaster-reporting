import {
  Activity,
  Check,
  ClipboardList,
  ExternalLink,
  HandHeart,
  LogOut,
  MapPinned,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  TriangleAlert,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type {
  AdminStats,
  AdminUser,
  Incident,
  IncidentStatus,
  ReliefRequest,
  ReliefStatus,
} from '../types';
import EvidenceDialog from './EvidenceDialog';
import StatusPill from './StatusPill';
import { categoryLabel, expiryLabel } from './format';
import { Alert, AlertDescription } from './ui/alert';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Separator } from './ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';
import { cn } from './lib/utils';

type Tab = 'incidents' | 'relief';

interface Props {
  user: AdminUser;
  items: Incident[];
  relief: ReliefRequest[];
  stats: AdminStats | null;
  error: string;
  busyId: string;
  dark: boolean;
  onToggleDark: () => void;
  onRefresh: () => void;
  onSignOut: () => void;
  onIncidentStatus: (incident: Incident, status: IncidentStatus) => void;
  onReject: (incident: Incident) => void;
  onReliefStatus: (request: ReliefRequest, status: ReliefStatus) => void;
}

export default function AdminDashboard(props: Props) {
  const { user, items, relief, stats, error, busyId } = props;
  const [tab, setTab] = useState<Tab>('incidents');
  const [rejecting, setRejecting] = useState<Incident | null>(null);
  const pending = items.filter((i) => i.status === 'pending_review').length;

  const cards = [
    {
      label: 'Awaiting review',
      value: stats?.pendingIncidents,
      Icon: TriangleAlert,
      tone: 'text-warning',
    },
    {
      label: 'Verified reports',
      value: stats?.verifiedIncidents,
      Icon: ShieldCheck,
      tone: 'text-success',
    },
    {
      label: 'Marked outdated',
      value: stats?.expiredIncidents,
      Icon: Activity,
      tone: 'text-muted-foreground',
    },
    {
      label: 'Relief in progress',
      value: stats?.openRelief,
      Icon: HandHeart,
      tone: 'text-primary',
    },
  ];

  const navItem = (id: Tab, label: string, Icon: typeof ClipboardList, badge?: number) => (
    <button
      type="button"
      aria-current={tab === id ? 'page' : undefined}
      onClick={() => setTab(id)}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors',
        tab === id
          ? 'bg-sidebar-accent text-sidebar-accent-foreground'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
    >
      <Icon className="size-4" />
      {label}
      {badge ? (
        <span className="bg-primary text-primary-foreground ml-auto rounded-full px-2 text-xs">
          {badge}
        </span>
      ) : null}
    </button>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="bg-sidebar border-sidebar-border sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-1 border-r p-4 lg:flex">
        <div className="mb-4 flex items-center gap-3 px-2 py-1">
          <span className="bg-primary text-primary-foreground grid size-9 place-items-center rounded-lg">
            <MapPinned className="size-4" />
          </span>
          <div className="leading-tight">
            <div className="font-semibold">FloodReady</div>
            <div className="text-muted-foreground text-xs">Community field desk</div>
          </div>
        </div>
        <p className="text-muted-foreground px-3 pb-1 text-xs font-medium tracking-wide uppercase">
          Operations
        </p>
        {navItem('incidents', 'Incident reports', ClipboardList, pending)}
        {navItem('relief', 'Relief requests', HandHeart)}
        <a
          href="https://www.dmc.gov.lk/"
          target="_blank"
          rel="noreferrer"
          className="text-muted-foreground hover:bg-muted hover:text-foreground flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium"
        >
          <ShieldCheck className="size-4" /> Official sources
          <ExternalLink className="ml-auto size-3.5" />
        </a>
        <div className="mt-auto grid gap-3">
          <p className="text-muted-foreground bg-muted rounded-lg p-3 text-xs">
            Reports need human review before public verification. Verified means reviewed by a
            moderator, not by a government agency.
          </p>
          <Separator />
          <div className="flex items-center gap-2.5">
            <Avatar>
              <AvatarFallback>{(user.email || 'A').slice(0, 1).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-sm font-medium">{user.email}</div>
              <div className="text-muted-foreground text-xs">Administrator</div>
            </div>
            <Button variant="ghost" size="icon-sm" aria-label="Sign out" onClick={props.onSignOut}>
              <LogOut />
            </Button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">
              {tab === 'incidents' ? 'Community reports' : 'Relief coordination'}
            </h1>
            <p className="text-muted-foreground mt-1">
              {pending
                ? `${pending} report${pending === 1 ? '' : 's'} waiting for review.`
                : 'The review queue is clear.'}{' '}
              Community-submitted, not official warnings.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label={props.dark ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={props.onToggleDark}
            >
              {props.dark ? <Sun /> : <Moon />}
            </Button>
            <Button variant="outline" onClick={props.onRefresh}>
              <RefreshCw /> Refresh
            </Button>
            <Button variant="outline" className="lg:hidden" onClick={props.onSignOut}>
              <LogOut /> Sign out
            </Button>
          </div>
        </header>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
          {cards.map(({ label, value, Icon, tone }) => (
            <Card key={label} size="sm">
              <CardContent className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-muted-foreground text-sm">{label}</p>
                  <p className="mt-1 text-3xl font-semibold">{value ?? '—'}</p>
                </div>
                <Icon className={cn('size-6', tone)} />
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="mb-4 lg:hidden">
          <TabsList>
            <TabsTrigger value="incidents">Incidents</TabsTrigger>
            <TabsTrigger value="relief">Relief</TabsTrigger>
          </TabsList>
        </Tabs>

        {tab === 'incidents' ? (
          <Card>
            <CardHeader>
              <CardTitle>Review queue</CardTitle>
              <CardDescription>
                Check each observation and its private evidence before changing status.{' '}
                {items.length} reports.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Incident</TableHead>
                    <TableHead>Area</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((incident) => {
                    const busy = busyId === incident._id;
                    const expiry = ['pending_review', 'verified'].includes(incident.status)
                      ? expiryLabel(incident.expiresAt)
                      : null;
                    return (
                      <TableRow key={incident._id}>
                        <TableCell className="max-w-72 whitespace-normal">
                          <div className="font-medium">{incident.title}</div>
                          <div className="text-muted-foreground text-xs capitalize">
                            {categoryLabel(incident.category)}
                          </div>
                          <EvidenceDialog
                            incidentId={incident._id}
                            count={incident.evidenceCount || 0}
                          />
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <div>{incident.district}</div>
                          <div className="text-muted-foreground text-xs">
                            {incident.locationLabel}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <div>
                            {incident.isDemo
                              ? 'Demo data'
                              : new Date(incident.createdAt).toLocaleString()}
                          </div>
                          {expiry && <div className="text-muted-foreground text-xs">{expiry}</div>}
                        </TableCell>
                        <TableCell>
                          <StatusPill status={incident.status} />
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap justify-end gap-1.5">
                            {incident.status !== 'verified' && (
                              <Button
                                size="sm"
                                disabled={busy}
                                onClick={() => props.onIncidentStatus(incident, 'verified')}
                              >
                                <Check /> Verify
                              </Button>
                            )}
                            {incident.status !== 'expired' && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => props.onIncidentStatus(incident, 'expired')}
                              >
                                Outdated
                              </Button>
                            )}
                            {incident.status !== 'resolved' && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => props.onIncidentStatus(incident, 'resolved')}
                              >
                                Resolve
                              </Button>
                            )}
                            <Button
                              size="icon-sm"
                              variant="destructive"
                              aria-label={`Reject ${incident.title}`}
                              disabled={busy}
                              onClick={() => setRejecting(incident)}
                            >
                              <X />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {!items.length && (
                <p className="text-muted-foreground py-10 text-center">
                  No incident reports are available.
                </p>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Community requests</CardTitle>
              <CardDescription>
                Approve requests before publishing them to the public page. {relief.length}{' '}
                requests.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Request</TableHead>
                    <TableHead>Area</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {relief.map((request) => {
                    const busy = busyId === request._id;
                    return (
                      <TableRow key={request._id}>
                        <TableCell className="max-w-72 whitespace-normal">
                          <div className="font-medium">{request.title}</div>
                          <div className="text-muted-foreground text-xs">
                            {request.needType} · {request.quantity || 'Quantity not specified'}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <div>{request.district}</div>
                          <div className="text-muted-foreground text-xs">
                            {request.locationLabel}
                          </div>
                        </TableCell>
                        <TableCell className="capitalize">{request.priority}</TableCell>
                        <TableCell>
                          <StatusPill status={request.status} />
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap justify-end gap-1.5">
                            {request.status === 'pending_review' && (
                              <Button
                                size="sm"
                                disabled={busy}
                                onClick={() => props.onReliefStatus(request, 'open')}
                              >
                                Approve
                              </Button>
                            )}
                            {request.status !== 'coordinating' &&
                              request.status !== 'fulfilled' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={busy}
                                  onClick={() => props.onReliefStatus(request, 'coordinating')}
                                >
                                  Coordinate
                                </Button>
                              )}
                            {request.status !== 'fulfilled' && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => props.onReliefStatus(request, 'fulfilled')}
                              >
                                Fulfilled
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {!relief.length && (
                <p className="text-muted-foreground py-10 text-center">
                  No assistance requests are available.
                </p>
              )}
            </CardContent>
          </Card>
        )}
        <p className="text-muted-foreground mt-6 flex items-center gap-2 text-xs">
          <ShieldCheck className="size-4" /> Every status change is timestamped and recorded.
          Platform verification is not government endorsement.
        </p>
      </main>

      <Dialog open={!!rejecting} onOpenChange={(open) => !open && setRejecting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject this report?</DialogTitle>
            <DialogDescription>
              “{rejecting?.title}” will be hidden from public results. The action is recorded in its
              history.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejecting(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (rejecting) props.onReject(rejecting);
                setRejecting(null);
              }}
            >
              Reject report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

'use client';

import { use, useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCheck,
  CheckCircle2,
  Clock,
  Inbox,
  MessageCircle,
  MessageSquareText,
  SearchCheck,
  XCircle,
} from 'lucide-react';
import type { MessageBucket, MessageStatusItem, SendJob } from '@harusi/api-client';
import type { Locale } from '@harusi/i18n';
import { PageHeader } from '@/components/console/page-header';
import { QueryState } from '@/components/console/query-state';
import { useQuotaToast } from '@/components/console/quota';
import { Button } from '@/components/ui/button';
import { Banner, Card, Chip, EmptyState, Skeleton, StatusPill } from '@/components/ui/display';
import { ConfirmSheet } from '@/components/ui/overlay';
import { useToast } from '@/components/ui/toast';
import { getRepository, newIdempotencyKey } from '@/lib/repo';
import { eventScopedKeys, qk } from '@/lib/queries';
import { useNetworkStatus } from '@/lib/use-mock-controls';
import { formatRelative } from '@/lib/format';
import { cn } from '@/lib/cn';

type Tab = 'all' | MessageBucket;
type Resend = { channel: 'whatsapp' | 'sms'; items: MessageStatusItem[] };

/** Invitations and reminders can be sent again on a chosen channel from here; other kinds cannot. */
const resendable = (m: MessageStatusItem) =>
  m.hasPhone && (m.kind === 'invite' || m.kind === 'reminder');

/** A provider error as a short reason the organiser understands. */
function errorKey(error: string | null) {
  if (!error) return null;
  if (error.includes('quota_exceeded')) return 'quota_exceeded';
  if (error.includes('not_on_whatsapp') || /exists"?\s*:\s*false/i.test(error))
    return 'not_on_whatsapp';
  if (error.includes('no provider configured')) return 'no_provider';
  if (error.includes('sending paused')) return 'paused';
  return 'other';
}

/** What a finished send did, from the job the repository hands back. */
function tally(jobs: SendJob[]) {
  let sent = 0;
  let failed = 0;
  let total = 0;
  for (const j of jobs) {
    sent += j.counts.sent + j.counts.delivered + j.counts.queued;
    failed += j.counts.failed;
    total += j.total;
  }
  return { sent, failed, skipped: Math.max(0, total - sent - failed) };
}

function MessageStatusInner({ id }: { id: string }) {
  const t = useTranslations('messageStatus');
  const ts = useTranslations('send');
  const tch = useTranslations('channel');
  const tc = useTranslations('common');
  const tst = useTranslations('states');
  const locale = useLocale() as Locale;
  const toast = useToast();
  const quota = useQuotaToast(id);
  const net = useNetworkStatus();
  const queryClient = useQueryClient();

  const status = useQuery({
    queryKey: qk.messageStatus(id),
    queryFn: () => getRepository().listMessageStatus(id),
    // delivery reports come in by themselves; the page follows them while it is open
    refetchInterval: 15_000,
  });
  const [tab, setTab] = useState<Tab | null>(null);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [pending, setPending] = useState<Resend | null>(null);

  const refresh = () =>
    Promise.all(
      [...eventScopedKeys(id), ['send-preview', id]].map((k) =>
        queryClient.invalidateQueries({ queryKey: k }),
      ),
    );

  const resend = useMutation({
    mutationFn: async ({ channel, items }: Resend) => {
      const jobs: SendJob[] = [];
      // one send per kind: invitations go again as invitations, reminders as reminders
      for (const kind of ['invite', 'reminder'] as const) {
        const guestIds = items.filter((m) => m.kind === kind).map((m) => m.guestId);
        if (!guestIds.length) continue;
        jobs.push(
          await getRepository().sendInvitations(id, {
            audience: { kind: 'selected', guestIds },
            channel,
            // the channel picked here is the only one used: no paid SMS behind WhatsApp (ADR 064)
            whatsappFallbackToSms: false,
            scheduleAt: null,
            kind,
            idempotencyKey: newIdempotencyKey(),
          }),
        );
      }
      return tally(jobs);
    },
    onSuccess: async (r) => {
      setPending(null);
      setSelected({});
      toast({ tone: r.failed ? 'info' : 'success', title: t('resent', r) });
      await refresh();
    },
    onError: (e) => {
      setPending(null);
      if (!quota(e)) toast({ tone: 'error', title: tst('errorTitle') });
    },
  });

  const check = useMutation({
    mutationFn: () => getRepository().checkWhatsappNumbers(id),
    onSuccess: async (r) => {
      toast({
        tone: 'success',
        title: ts('checkWhatsappDone', { yes: r.onWhatsapp, no: r.notOnWhatsapp }),
      });
      await refresh();
    },
    onError: () => toast({ tone: 'error', title: tst('errorTitle') }),
  });

  const data = status.data;
  const current: Tab = tab ?? (data && data.counts.failed > 0 ? 'failed' : 'all');
  const rows = useMemo(
    () => (data?.items ?? []).filter((m) => current === 'all' || m.status === current),
    [data, current],
  );
  const chosen = rows.filter((m) => selected[m.id] && resendable(m));
  const allChosen = rows.some(resendable) && rows.filter(resendable).every((m) => selected[m.id]);
  const whatsappOff = (m: MessageStatusItem) =>
    !data?.whatsappAvailable || m.whatsappStatus === 'no';

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        back={
          <Link
            href={`/app/e/${id}/send`}
            className="inline-flex min-h-11 items-center gap-1.5 self-start font-semibold text-primary"
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
            {t('back')}
          </Link>
        }
        actions={
          data?.canCheckWhatsapp ? (
            <Button
              size="sm"
              variant="secondary"
              icon={<SearchCheck className="size-4" aria-hidden="true" />}
              onClick={() => check.mutate()}
              loading={check.isPending}
              loadingLabel={ts('checkingWhatsapp')}
              disabled={!net.online}
              data-testid="check-whatsapp"
            >
              {ts('checkWhatsapp')}
            </Button>
          ) : null
        }
      />

      <QueryState query={status} skeleton={<Skeleton className="h-96" />}>
        {(d) =>
          d.items.length === 0 ? (
            <Card>
              <EmptyState
                icon={<Inbox className="size-7" />}
                title={t('empty')}
                action={
                  <Link
                    href={`/app/e/${id}/send`}
                    className="inline-flex min-h-11 items-center font-semibold text-primary"
                  >
                    {t('back')}
                  </Link>
                }
              />
            </Card>
          ) : (
            <>
              <div
                className="flex gap-2 overflow-x-auto pb-1"
                role="group"
                aria-label={t('title')}
                data-testid="status-tabs"
              >
                {(['all', 'sent', 'delivered', 'failed'] as const).map((k) => (
                  <Chip
                    key={k}
                    pressed={current === k}
                    onClick={() => {
                      setTab(k);
                      setSelected({});
                    }}
                    count={
                      k === 'all'
                        ? d.counts.sent + d.counts.delivered + d.counts.failed
                        : d.counts[k]
                    }
                  >
                    {t(`tabs.${k}`)}
                  </Chip>
                ))}
              </div>
              <p className="text-sm text-muted">
                {t(`help.${current}`)} {t('autoRefresh')}
              </p>

              {!d.whatsappAvailable ? (
                <Banner tone="info">{ts('whatsappUnavailable')}</Banner>
              ) : null}

              <Card>
                {rows.length === 0 ? (
                  <p className="py-6 text-center text-muted">{t('emptyTab')}</p>
                ) : (
                  <>
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3"
                      data-testid="bulk-bar"
                    >
                      <label className="flex min-h-11 items-center gap-3 font-medium">
                        <input
                          type="checkbox"
                          className="size-5 accent-[var(--hp-primary)]"
                          checked={allChosen}
                          disabled={!rows.some(resendable)}
                          onChange={(ev) =>
                            setSelected(
                              ev.target.checked
                                ? Object.fromEntries(
                                    rows.filter(resendable).map((m) => [m.id, true]),
                                  )
                                : {},
                            )
                          }
                        />
                        {chosen.length ? t('selected', { count: chosen.length }) : t('selectAll')}
                      </label>
                      {chosen.length ? (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={<MessageCircle className="size-4" aria-hidden="true" />}
                            disabled={!d.whatsappAvailable || !net.online}
                            onClick={() => setPending({ channel: 'whatsapp', items: chosen })}
                          >
                            {t('resendWhatsapp')}
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={<MessageSquareText className="size-4" aria-hidden="true" />}
                            disabled={!net.online}
                            onClick={() => setPending({ channel: 'sms', items: chosen })}
                          >
                            {t('resendSms')}
                          </Button>
                        </div>
                      ) : null}
                    </div>
                    <ul className="flex flex-col divide-y divide-border" data-testid="status-list">
                      {rows.map((m) => (
                        <StatusRow
                          key={m.id}
                          eventId={id}
                          m={m}
                          locale={locale}
                          checked={!!selected[m.id]}
                          onCheck={(v) => setSelected((s) => ({ ...s, [m.id]: v }))}
                          whatsappOff={whatsappOff(m)}
                          online={net.online}
                          onResend={(channel) => setPending({ channel, items: [m] })}
                        />
                      ))}
                    </ul>
                  </>
                )}
              </Card>
            </>
          )
        }
      </QueryState>

      <ConfirmSheet
        open={!!pending}
        onOpenChange={(o) => (o ? null : setPending(null))}
        tone="primary"
        title={t('confirmTitle', {
          count: pending?.items.length ?? 0,
          channel: tch(pending?.channel ?? 'sms'),
        })}
        consequence={
          <p>{pending?.channel === 'whatsapp' ? t('confirmWhatsapp') : t('confirmSms')}</p>
        }
        confirmLabel={t('confirm')}
        cancelLabel={tc('cancel')}
        closeLabel={tc('close')}
        loading={resend.isPending}
        onConfirm={() => {
          if (pending) resend.mutate(pending);
        }}
      />
    </div>
  );
}

function StatusRow({
  eventId,
  m,
  locale,
  checked,
  onCheck,
  whatsappOff,
  online,
  onResend,
}: {
  eventId: string;
  m: MessageStatusItem;
  locale: Locale;
  checked: boolean;
  onCheck: (v: boolean) => void;
  whatsappOff: boolean;
  online: boolean;
  onResend: (channel: 'whatsapp' | 'sms') => void;
}) {
  const t = useTranslations('messageStatus');
  const tch = useTranslations('channel');
  const err = m.status === 'failed' ? errorKey(m.error) : null;
  const canResend = resendable(m);
  const pill =
    m.status === 'failed' ? (
      <StatusPill tone="danger" icon={<XCircle className="size-4" aria-hidden="true" />}>
        {t('status.failed')}
      </StatusPill>
    ) : m.status === 'delivered' ? (
      <StatusPill
        tone="success"
        icon={
          m.read ? (
            <CheckCheck className="size-4" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="size-4" aria-hidden="true" />
          )
        }
      >
        {m.read ? t('status.read') : t('status.delivered')}
      </StatusPill>
    ) : (
      <StatusPill tone="info" icon={<Clock className="size-4" aria-hidden="true" />}>
        {t('status.sent')}
      </StatusPill>
    );
  return (
    <li className="flex items-start gap-3 py-3" data-testid="status-row" data-status={m.status}>
      <input
        type="checkbox"
        className="mt-1 size-5 shrink-0 accent-[var(--hp-primary)]"
        aria-label={t('select', { name: m.guestName })}
        checked={checked}
        disabled={!canResend}
        onChange={(ev) => onCheck(ev.target.checked)}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <Link
            href={`/app/e/${eventId}/guests/${m.guestId}`}
            className="font-semibold underline-offset-2 hover:underline"
          >
            {m.guestName}
          </Link>
          <span className="text-sm text-muted">
            {t(`kind.${m.kind}`)} · {formatRelative(m.createdAt, locale)}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {pill}
          <span className="inline-flex items-center gap-1 text-muted">
            {m.channel === 'whatsapp' ? (
              <MessageCircle className="size-4 text-success" aria-hidden="true" />
            ) : (
              <MessageSquareText className="size-4 text-info" aria-hidden="true" />
            )}
            {tch(m.channel)}
          </span>
          {m.whatsappStatus ? (
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-xs font-medium',
                m.whatsappStatus === 'yes' ? 'bg-success/12' : 'bg-ink/6 text-muted',
              )}
            >
              {t(`whatsapp.${m.whatsappStatus}`)}
            </span>
          ) : null}
        </div>
        {err ? (
          <p className="text-sm text-danger">
            {t(`errors.${err}`)}
            {err === 'other' && m.error ? <span className="text-muted"> ({m.error})</span> : null}
          </p>
        ) : null}
        {canResend ? (
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              size="sm"
              variant="secondary"
              icon={<MessageCircle className="size-4" aria-hidden="true" />}
              disabled={whatsappOff || !online}
              onClick={() => onResend('whatsapp')}
              data-testid="resend-whatsapp"
            >
              {t('resendWhatsapp')}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={<MessageSquareText className="size-4" aria-hidden="true" />}
              disabled={!online}
              onClick={() => onResend('sms')}
              data-testid="resend-sms"
            >
              {t('resendSms')}
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted">
            {!m.hasPhone ? (
              t('noPhone')
            ) : m.kind === 'pledge_reminder' ? (
              <Link
                href={`/app/e/${eventId}/pledges`}
                className="font-semibold text-primary underline-offset-2 hover:underline"
              >
                {t('fromContributions')}
              </Link>
            ) : (
              t('notResendable')
            )}
          </p>
        )}
      </div>
    </li>
  );
}

export default function MessageStatusPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <MessageStatusInner id={id} />;
}

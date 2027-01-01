'use client';

import { use, useEffect } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  CircleCheck,
  CircleX,
  Copy,
  ReceiptText,
  ShieldAlert,
  Smartphone,
} from 'lucide-react';
import type { Locale } from '@harusi/i18n';
import { QueryState } from '@/components/console/query-state';
import { Button, buttonClasses } from '@/components/ui/button';
import { Card, EmptyState, KeyValue, Skeleton } from '@/components/ui/display';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/cn';
import { formatDateTimeShort, formatMoney, formatNumber } from '@/lib/format';
import {
  nextStep,
  pollInterval,
  purchaseOutcome,
  type PurchaseOutcome,
} from '@/lib/purchase-outcome';
import { qk, useEvent, useSession } from '@/lib/queries';
import { getRepository } from '@/lib/repo';
import { useCopied } from '@/lib/use-copied';

const LOOK: Record<PurchaseOutcome, { icon: typeof CircleCheck; cls: string }> = {
  paid: { icon: CircleCheck, cls: 'bg-success/10 text-success' },
  gift: { icon: CircleCheck, cls: 'bg-success/10 text-success' },
  waiting: { icon: Smartphone, cls: 'bg-primary/10 text-primary' },
  ordered: { icon: ReceiptText, cls: 'bg-primary/10 text-primary' },
  failed: { icon: CircleX, cls: 'bg-danger/10 text-danger' },
  cancelled: { icon: CircleX, cls: 'bg-border/50 text-muted' },
};

/**
 * Asante: where the owner lands after buying cards or reminders (ADR 042). It reads the order itself,
 * so a refresh or a saved link always shows the true status, and a slow phone payment turns into the
 * thank-you by itself.
 */
export default function PurchasePage({
  params,
}: {
  params: Promise<{ id: string; purchaseId: string }>;
}) {
  const { id, purchaseId } = use(params);
  const t = useTranslations('billing.thanks');
  const tb = useTranslations('billing');
  const tSms = useTranslations('sms.credits');
  const tn = useTranslations('nav');
  const tc = useTranslations('common');
  const locale = useLocale() as Locale;
  const toast = useToast();
  const { copied, copy } = useCopied();
  const queryClient = useQueryClient();
  const session = useSession();
  const event = useEvent(id);
  const isOwner = session.data?.role === 'owner';
  const purchase = useQuery({
    queryKey: qk.purchase(id, purchaseId),
    queryFn: () => getRepository().getPurchase(id, purchaseId),
    enabled: isOwner,
    staleTime: 0,
    refetchInterval: (q) =>
      pollInterval(q.state.data ? purchaseOutcome(q.state.data) : null, q.state.dataUpdateCount),
  });
  const billing = useQuery({
    queryKey: qk.billing(id),
    queryFn: () => getRepository().getBilling(id),
    enabled: isOwner,
  });

  // Coming from a checkout sheet far down a long page, the browser keeps that scroll position on phones.
  // Braces matter: newer Chrome returns a promise from scrollTo, which React would call as cleanup.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // The payment may arrive while this page is open: the balances shown elsewhere are then stale.
  const status = purchase.data?.status;
  useEffect(() => {
    if (status && status !== 'pending')
      void queryClient.invalidateQueries({ queryKey: qk.billing(id) });
  }, [status, id, queryClient]);

  if (session.data && !isOwner) {
    return <EmptyState icon={<ShieldAlert className="size-7" />} title={tn('ownerOnly')} />;
  }

  const smsOnly = event.data?.product === 'sms';
  const history = `/app/e/${id}/billing`;

  return (
    <div className="mx-auto max-w-xl pb-24 md:pb-8">
      <QueryState query={purchase} skeleton={<Skeleton className="h-96" />}>
        {(p) => {
          const outcome = purchaseOutcome(p);
          const { icon: Icon, cls } = LOOK[outcome];
          const credited = outcome === 'paid' || outcome === 'gift';
          const next = nextStep(id, p, {
            smsOnly,
            cardsToGenerate: billing.data?.cardsToGenerate ?? 0,
          });
          const messages = formatNumber(p.adds.messages);
          const credit = [
            p.adds.cards > 0 ? tb('cards', { n: formatNumber(p.adds.cards) }) : null,
            p.adds.messages > 0
              ? smsOnly
                ? tSms('pack', { count: messages })
                : tb('creditPack', { n: messages })
              : null,
          ]
            .filter(Boolean)
            .join(' + ');
          return (
            <div className="flex flex-col gap-6" data-testid="purchase-result" data-state={outcome}>
              <div className="flex flex-col items-center gap-3 pt-4 text-center" role="status">
                <span
                  className={cn('flex size-16 items-center justify-center rounded-full', cls)}
                  aria-hidden="true"
                >
                  <Icon className="size-8" />
                </span>
                <h1 className="font-display text-3xl leading-tight font-semibold">
                  {t(`${outcome}.title`)}
                </h1>
                <p className="max-w-md text-muted">{t(`${outcome}.body`)}</p>
              </div>

              {outcome === 'ordered' && p.reference ? (
                <Card>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm text-muted">{t('referenceLabel')}</p>
                      <p
                        className="tabular text-2xl font-bold break-all"
                        data-testid="purchase-reference"
                      >
                        {p.reference}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      icon={
                        copied === 'reference' ? (
                          <Check className="ks-tick-in size-4" aria-hidden="true" />
                        ) : (
                          <Copy className="size-4" aria-hidden="true" />
                        )
                      }
                      onClick={async () => {
                        if (await copy(p.reference!, 'reference'))
                          toast({ tone: 'success', title: tc('copied') });
                        else toast({ tone: 'error', title: t('copyFailed') });
                      }}
                    >
                      {t('copy')}
                    </Button>
                  </div>
                </Card>
              ) : null}

              <Card title={t('summary')} titleId="order-summary">
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <KeyValue label={credited ? t('added') : t('item')}>{credit}</KeyValue>
                  {p.method !== 'grant' ? (
                    <KeyValue label={outcome === 'paid' ? t('amountPaid') : t('amount')}>
                      <span className="tabular">{formatMoney(p.amount, p.currency)}</span>
                    </KeyValue>
                  ) : null}
                  <KeyValue label={t('date')}>
                    {formatDateTimeShort(p.paidAt ?? p.createdAt, locale)}
                  </KeyValue>
                  {p.reference && outcome !== 'ordered' ? (
                    <KeyValue label={t('referenceLabel')}>
                      <span className="tabular break-all">{p.reference}</span>
                    </KeyValue>
                  ) : null}
                </dl>
              </Card>

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                {credited ? (
                  <Link
                    href={next.href}
                    className={buttonClasses('primary', 'lg')}
                    data-testid="purchase-next"
                  >
                    {t(`next.${next.key}`)}
                  </Link>
                ) : null}
                {outcome === 'failed' || outcome === 'cancelled' ? (
                  <Link href={history} className={buttonClasses('primary', 'lg')}>
                    {t('tryAgain')}
                  </Link>
                ) : (
                  <Link href={history} className={buttonClasses('ghost', 'lg')}>
                    {t('viewOrders')}
                  </Link>
                )}
              </div>
            </div>
          );
        }}
      </QueryState>
    </div>
  );
}

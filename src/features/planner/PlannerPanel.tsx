import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { ArrowLeft, ArrowRight, Pencil } from 'lucide-react-native';
import { Button } from '~/components/ui/Button';
import { Text } from '~/components/ui/Text';
import { Select } from '~/components/ui/Select';
import { Empty } from '~/components/ui/Empty';
import { SmoothContent } from '~/components/ui/Motion';
import { RefreshSkeleton, SkeletonCards } from '~/components/ui/Skeleton';
import { QueryError } from '~/components/ui/QueryError';
import { Card } from '~/components/ui/Card';
import { useJourneyPlan } from '~/hooks/useJourneyPlan';
import { useTranslation } from '~/hooks/useTranslation';
import type { LocationState } from '~/hooks/useLocation';
import { fonts, radii, type, useTheme } from '~/lib/theme';
import { usePlannerStore } from '~/store/usePlannerStore';
import { preferenceCount } from './model/options';
import { sortJourneys } from './model/journey';
import { PlannerForm } from './components/PlannerForm';
import { JourneyCard } from './components/JourneyCard';
import { JourneyDetails } from './components/JourneyDetails';

export function PlannerPanel({ location }: { location: LocationState }) {
  const result = useJourneyPlan();
  const request = usePlannerStore((state) => state.request);
  const [editing, setEditing] = useState(false);
  const sort = usePlannerStore((state) => state.sort);
  const detail = usePlannerStore((state) => state.detail);
  const selectedId = usePlannerStore((state) => state.selectedId);
  const { t, language } = useTranslation();
  const c = useTheme();
  const journeys = sortJourneys(result.data?.journeys ?? [], sort);
  const selected = journeys.find((journey) => journey.id === selectedId) ?? journeys[0];
  const fastest = Math.min(...journeys.map((journey) => journey.duration));

  return (
    <ScrollView
      key={detail ? selected?.id : 'results'}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 12, gap: 10 }}
    >
      {detail && selected ? (
        <SmoothContent key={`detail-${selected.id}`}>
          <JourneyDetails journey={selected} />
        </SmoothContent>
      ) : (
        <SmoothContent key={editing || !request ? 'planner-form' : 'planner-results'} style={{ gap: 14 }}>
          {request && !editing ? (
            <View
              style={{
                padding: 12,
                backgroundColor: c.surface,
                borderWidth: 1,
                borderColor: c.border,
                borderRadius: radii.card,
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: 10,
              }}
            >
              <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
                <View style={{ gap: 3 }}>
                  <Text style={{ fontSize: 14, lineHeight: 19, fontFamily: fonts.semibold, color: c.text }}>
                    {request.from.name}
                  </Text>
                  <Text style={{ fontSize: 14, lineHeight: 19, fontFamily: fonts.semibold, color: c.text }}>
                    → {request.to.name}
                  </Text>
                </View>
                <Text style={{ fontSize: 12.5, lineHeight: 17, fontFamily: fonts.regular, color: c.muted }}>
                  {t(request.arriveBy ? 'planner_arrive_by' : 'planner_depart_at')} ·{' '}
                  {new Intl.DateTimeFormat(language === 'hu' ? 'hu-HU' : 'en-GB', {
                    month: 'short',
                    day: 'numeric',
                    timeZone: 'UTC',
                  }).format(new Date(`${request.date}T12:00:00Z`))}{' '}
                  · {request.time}
                  {request.preferences && preferenceCount(request.preferences) > 0
                    ? ` · ${t('planner_options')} (${preferenceCount(request.preferences)})`
                    : ''}
                </Text>
              </View>
              <Button
                icon={Pencil}
                variant="surface"
                size="small"
                label={t('planner_edit_search')}
                onPress={() => setEditing(true)}
                style={{ flexShrink: 0 }}
              />
            </View>
          ) : (
            <PlannerForm
              loading={result.isFetching}
              location={location}
              onSearch={() => setEditing(false)}
            />
          )}

          {request && !editing && (
            <View style={{ position: 'relative', gap: 12 }}>
              <RefreshSkeleton active={result.isFetching && !!result.data} />
              {result.isFetching && !result.data && (
                <SmoothContent key="planner-skeleton" subtle>
                  <SkeletonCards kind="journey" count={3} />
                </SmoothContent>
              )}
              {result.isError && (
                <QueryError
                  stale={!!result.data}
                  retry={() => {
                    void result.refetch();
                  }}
                />
              )}
              {!result.isFetching && result.data && !journeys.length && (
                <View style={{ gap: 8 }}>
                  <Empty message={t('planner_no_journeys')} />
                  {result.data.errors.map((error) => (
                    <Text key={error} style={{ fontSize: 13.5, lineHeight: 19, color: c.secondary }}>
                      {error}
                    </Text>
                  ))}
                </View>
              )}
              {!!journeys.length && (
                <SmoothContent key="planner-journeys" style={{ gap: 12 }}>
                  <View
                    style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}
                  >
                    <Text
                      accessibilityLiveRegion="polite"
                      style={{ flex: 1, ...type.micro, color: c.muted }}
                    >
                      {t('planner_results', { count: journeys.length })}
                    </Text>
                    <View style={{ width: 164 }}>
                      <Select
                        label={t('planner_sort')}
                        value={sort}
                        options={(['recommended', 'duration', 'transfers', 'walk', 'arrival', 'departure'] as const).map(
                          (value) => ({ value, label: t(`planner_sort_${value}`) }),
                        )}
                        onChange={(value) =>
                          usePlannerStore.getState().setSort(value as typeof sort)
                        }
                      />
                    </View>
                  </View>
                  <View>
                    {journeys.map((journey) => (
                      <JourneyCard
                        key={journey.id}
                        journey={journey}
                        selected={journey.id === selectedId}
                        fastest={journey.duration === fastest}
                        onPress={() => usePlannerStore.getState().selectJourney(journey.id)}
                      />
                    ))}
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Button
                      icon={ArrowLeft}
                      label={t('planner_earlier')}
                      disabled={!result.data?.previousPageCursor}
                      onPress={() =>
                        usePlannerStore
                          .getState()
                          .search({ ...request, pageCursor: result.data?.previousPageCursor })
                      }
                      style={{ flex: 1 }}
                    />
                    <Button
                      icon={ArrowRight}
                      label={t('planner_later')}
                      disabled={!result.data?.nextPageCursor}
                      onPress={() =>
                        usePlannerStore
                          .getState()
                          .search({ ...request, pageCursor: result.data?.nextPageCursor })
                      }
                      style={{ flex: 1 }}
                    />
                  </View>
                  <Text style={{ fontSize: 12.5, color: c.muted, lineHeight: 18 }}>
                    {t('planner_timetable_note')}
                  </Text>
                </SmoothContent>
              )}
              {result.data?.warnings.map((warning) => (
                <Card key={warning} tone="warning" style={{ padding: 10 }}>
                  <Text style={{ fontSize: 13, color: c.warning }}>{warning}</Text>
                </Card>
              ))}
            </View>
          )}
        </SmoothContent>
      )}
    </ScrollView>
  );
}

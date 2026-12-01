"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ClipboardListIcon,
  CircleCheckBigIcon,
  CopyIcon,
  DownloadIcon,
  LanguagesIcon,
  LayersIcon,
  Link2Icon,
  Loader2Icon,
  SendHorizonalIcon,
  TextIcon,
  RefreshCcwDot,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { sileo } from "sileo";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  CardMetaRow,
  CommunityCard,
  CommunityCardSkeleton,
} from "@/components/community/community-card";
import {
  DataToolbar,
  PaginationRow,
} from "@/components/base-data/shared";
import {
  SurveyFiltersDialog,
  type SurveyAppliedFilters,
} from "@/components/survey/survey-filters-dialog";
import { SurveyAssignTargetsDialog } from "@/components/survey/survey-assign-targets-dialog";
import { SurveyCloneDialog } from "@/components/survey/survey-clone-dialog";
import {
  useDeleteSurveyMutation,
  usePublishSurveyMutation,
  useSurveysQuery,
} from "@/hooks/use-surveys";
import {
  exportSurveySubmissionsBySurveyId,
  type SurveyListItem,
} from "@/lib/api/surveys";
import { downloadBaseDataCsv, exportFilename, slugifyForFilename } from "@/lib/base-data-csv";
import { buildSurveySubmissionsExportCsv } from "@/lib/survey-submissions-export-csv";
import { useIsViewerAdmin } from "@/hooks/use-viewer-admin";
import { useEmailExportConfirmation } from "@/components/export/email-export-provider";
import { DownloadExportRequiredError } from "@/lib/api/export";

const PAGE_SIZE = 10;

function SurveyStatusBadge({ status }: { status?: string }) {
  const tBadge = useTranslations("survey.list.statusBadge");
  const normalized = (status ?? "").toUpperCase();
  if (normalized === "PUBLISHED") {
    return (
      <Badge className="border-transparent bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
        {tBadge("published")}
      </Badge>
    );
  }

  if (normalized === "DRAFT") {
    return (
      <Badge variant="secondary" className="bg-muted text-muted-foreground">
        {tBadge("draft")}
      </Badge>
    );
  }

  return <Badge variant="outline">{status || "-"}</Badge>;
}

export function SurveysPage() {
  const isViewerAdmin = useIsViewerAdmin();
  const { offerRequiredExport, offerEmailExports } = useEmailExportConfirmation();
  const router = useRouter();
  const tList = useTranslations("survey.list");
  const tCard = useTranslations("survey.list.card");
  const tActions = useTranslations("common.actions");
  const tListEmpty = useTranslations("listEmpty");
  const tListEmptyEntity = useTranslations("listEmpty.entity");
  const tExport = useTranslations("survey.export");
  const tListCol = useTranslations("survey.export.list.columns");
  const tDelete = useTranslations("survey.list.delete");
  const tPublish = useTranslations("survey.list.publish");
  const tListActions = useTranslations("survey.list.actions");
  const tValidation = useTranslations("common.validation");

  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [appliedStatus, setAppliedStatus] = useState("");
  const [appliedTargetType, setAppliedTargetType] = useState("");
  const [appliedActivity, setAppliedActivity] = useState("");
  const [pendingDeleteSurvey, setPendingDeleteSurvey] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [pendingPublishSurvey, setPendingPublishSurvey] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [cloneSurveyTarget, setCloneSurveyTarget] = useState<{
    id: string;
    title: string;
    description: string;
  } | null>(null);
  const [assignTargetsSurvey, setAssignTargetsSurvey] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [assignTargetsOpen, setAssignTargetsOpen] = useState(false);
  /** Defer clearing survey payload until after dialog exit animation (Dialog overlay/content use duration-150). */
  const assignTargetsCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [exportAllPending, setExportAllPending] = useState(false);
  const [exportingSurveyId, setExportingSurveyId] = useState<string | null>(null);

  const untitledLabel = tList("untitled");

  const openAssignTargets = (payload: { id: string; title: string }) => {
    if (assignTargetsCloseTimerRef.current) {
      clearTimeout(assignTargetsCloseTimerRef.current);
      assignTargetsCloseTimerRef.current = null;
    }
    setAssignTargetsSurvey(payload);
    setAssignTargetsOpen(true);
  };

  const handleAssignTargetsOpenChange = (open: boolean) => {
    if (open) {
      setAssignTargetsOpen(true);
      return;
    }
    setAssignTargetsOpen(false);
    if (assignTargetsCloseTimerRef.current) clearTimeout(assignTargetsCloseTimerRef.current);
    assignTargetsCloseTimerRef.current = setTimeout(() => {
      assignTargetsCloseTimerRef.current = null;
      setAssignTargetsSurvey(null);
    }, 220);
  };

  useEffect(() => {
    return () => {
      if (assignTargetsCloseTimerRef.current) {
        clearTimeout(assignTargetsCloseTimerRef.current);
      }
    };
  }, []);

  const isActiveFilter = useMemo(() => {
    if (appliedActivity === "ACTIVE") return true;
    if (appliedActivity === "INACTIVE") return false;
    return undefined;
  }, [appliedActivity]);

  const surveysQuery = useSurveysQuery({
    page,
    pageSize: PAGE_SIZE,
    searchQuery: searchQuery.trim() || undefined,
    status: appliedStatus || undefined,
    targetType: appliedTargetType || undefined,
    isActive: isActiveFilter,
  });
  const deleteMutation = useDeleteSurveyMutation();
  const publishMutation = usePublishSurveyMutation();
  const surveys = surveysQuery.data?.surveys ?? [];
  const hasActiveFilters = Boolean(appliedStatus || appliedTargetType || appliedActivity);
  const appliedFilters: SurveyAppliedFilters = useMemo(
    () => ({
      status: appliedStatus,
      targetType: appliedTargetType,
      activity: appliedActivity,
    }),
    [appliedStatus, appliedTargetType, appliedActivity]
  );

  const applySurveyFilters = (filters: SurveyAppliedFilters) => {
    setAppliedStatus(filters.status);
    setAppliedTargetType(filters.targetType);
    setAppliedActivity(filters.activity);
    setPage(1);
    setIsFilterOpen(false);
  };

  const hasSearch = Boolean(searchQuery.trim());
  const entityPlural = tListEmptyEntity("surveys");
  const emptyMessage = (() => {
    if (hasSearch && hasActiveFilters) {
      return tListEmpty("searchAndFilters", { entity: entityPlural });
    }
    if (hasSearch) {
      return tListEmpty("searchOnly", { entity: entityPlural });
    }
    if (hasActiveFilters) {
      return tListEmpty("filtersOnly", { entity: entityPlural });
    }
    return isViewerAdmin
      ? tListEmpty("emptyCatalog", { entity: entityPlural })
      : tList("emptyCatalogHint");
  })();

  const submissionsExportHeaders = useMemo(
    () => ({
      id: tListCol("id"),
      memberName: tListCol("memberName"),
      selfHelpGroupName: tListCol("selfHelpGroupName"),
      kebele: tListCol("kebele"),
      woreda: tListCol("woreda"),
      zone: tListCol("zone"),
      createdAt: tListCol("createdAt"),
      updatedAt: tListCol("updatedAt"),
    }),
    [tListCol]
  );

  const exportAllSurveysCsv = async () => {
    setExportAllPending(true);
    try {
      const allData: Record<string, unknown>[] = [];
      const emailJobs: { path: string; rowCount: number }[] = [];
      for (const survey of surveys) {
        try {
          const { data } = await exportSurveySubmissionsBySurveyId(survey.id);
          allData.push(...data);
        } catch (error) {
          if (error instanceof DownloadExportRequiredError) {
            emailJobs.push({
              path: `/api/export/survey-submissions/${encodeURIComponent(survey.id)}`,
              rowCount: error.rowCount,
            });
            continue;
          }
          throw error;
        }
      }
      if (emailJobs.length > 0) {
        offerEmailExports(emailJobs, {
          hasLocalDownload: allData.length > 0,
          onAccepted: () => {
            if (allData.length === 0) return;
            const { csv, rowCount } = buildSurveySubmissionsExportCsv(
              allData,
              submissionsExportHeaders,
              { groupBySurvey: true }
            );
            downloadBaseDataCsv(csv, exportFilename("surveys-submissions"));
            sileo.success({
              title: tExport("successTitle"),
              description: tExport("successDescription", { count: rowCount }),
            });
          },
        });
        return;
      }
      if (allData.length === 0) {
        sileo.warning({
          title: tExport("emptyTitle"),
          description: tExport("emptyDescription"),
        });
        return;
      }
      const { csv, rowCount } = buildSurveySubmissionsExportCsv(
        allData,
        submissionsExportHeaders,
        { groupBySurvey: true }
      );
      downloadBaseDataCsv(csv, exportFilename("surveys-submissions"));
      sileo.success({
        title: tExport("successTitle"),
        description: tExport("successDescription", { count: rowCount }),
      });
    } catch (error) {
      sileo.error({
        title: tExport("errorTitle"),
        description:
          error instanceof Error ? error.message : tValidation("unexpectedError"),
      });
    } finally {
      setExportAllPending(false);
    }
  };

  const exportSurveySubmissionsCsv = async (survey: SurveyListItem) => {
    setExportingSurveyId(survey.id);
    try {
      const { data } = await exportSurveySubmissionsBySurveyId(survey.id);
      if (data.length === 0) {
        sileo.warning({
          title: tExport("emptyTitle"),
          description: tExport("emptyDescription"),
        });
        return;
      }
      const { csv, rowCount } = buildSurveySubmissionsExportCsv(
        data,
        submissionsExportHeaders,
      );
      const nameSlug = slugifyForFilename(survey.title) || "survey";
      downloadBaseDataCsv(csv, exportFilename(`survey-submissions-${nameSlug}`));
      sileo.success({
        title: tExport("detailSuccessTitle"),
        description: tExport("successDescription", { count: rowCount }),
      });
    } catch (error) {
      if (offerRequiredExport(error, `/api/export/survey-submissions/${encodeURIComponent(survey.id)}`)) return;
      sileo.error({
        title: tExport("errorTitle"),
        description:
          error instanceof Error ? error.message : tValidation("unexpectedError"),
      });
    } finally {
      setExportingSurveyId(null);
    }
  };

  /** After delete, refetch and clamp page so we never sit past the last page or on an empty page. */
  const reconcilePageAfterDelete = async () => {
    const { data } = await surveysQuery.refetch();
    if (!data) return;
    const lastPage = Math.max(1, data.totalPages ?? 1);
    const current = page;
    let next = current;
    if (current > lastPage) next = lastPage;
    else if (data.surveys.length === 0 && data.totalElements > 0 && current > 1) next = 1;
    if (next !== current) setPage(next);
  };

  return (
    <div className="space-y-4">
      <DataToolbar
        searchPlaceholder={tList("searchPlaceholder")}
        searchValue={searchQuery}
        onSearchChange={(value) => {
          setSearchQuery(value);
          setPage(1);
        }}
        onAdd={() => router.push("/survey/builder")}
        addLabel={tList("addButton")}
        onExport={exportAllSurveysCsv}
        exportLabel={tExport("button")}
        exportPendingLabel={tExport("exporting")}
        exportPending={exportAllPending}
        onOpenFilters={() => setIsFilterOpen(true)}
        showFilterButton
        hasActiveFilters={hasActiveFilters}
      />

      {surveysQuery.isLoading ? (
        <CommunityCardSkeleton rowCount={3} />
      ) : surveysQuery.isError ? (
        <div className="rounded-xl border border-primary/10 bg-card px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">
            {surveysQuery.error instanceof Error
              ? surveysQuery.error.message
              : tList("loadError")}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="mt-4"
            onClick={() => surveysQuery.refetch()}
          >
            {tActions("retry")}
          </Button>
        </div>
      ) : surveys.length === 0 ? (
        <div className="rounded-xl border border-primary/10 bg-card px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">{emptyMessage}</p>
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
          {surveys.map((survey) => {
            const statusUpper = (survey.status ?? "").toUpperCase();
            const surveyTitle = survey.title || untitledLabel;
            const questions = survey.totalQuestions ?? 0;
            /** Assignment uses the survey’s target type (MEMBER → SHGs, etc.); it is not tied to publish status. */
            const extraMenuItems = (
              <>
                {statusUpper === "DRAFT" ? (
                  <DropdownMenuItem
                    className="text-[12px] whitespace-nowrap"
                    onClick={() =>
                      setPendingPublishSurvey({
                        id: survey.id,
                        title: surveyTitle,
                      })
                    }
                  >
                    <SendHorizonalIcon className="size-4" />
                    {tListActions("publish")}
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem
                  className="text-[12px] whitespace-nowrap"
                  disabled={exportingSurveyId === survey.id}
                  closeOnClick={false}
                  onClick={() => void exportSurveySubmissionsCsv(survey)}
                >
                  {exportingSurveyId === survey.id ? (
                    <Loader2Icon className="size-4 animate-spin" />
                  ) : (
                    <DownloadIcon className="size-4" />
                  )}
                  {exportingSurveyId === survey.id
                    ? tExport("exporting")
                    : tExport("actions.exportSummary")}
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-[12px] whitespace-nowrap"
                  onClick={() =>
                    setCloneSurveyTarget({
                      id: survey.id,
                      title: surveyTitle,
                      description: survey.description ?? "",
                    })
                  }
                >
                  <CopyIcon className="size-4" />
                  {tListActions("clone")}
                </DropdownMenuItem>
                {survey.isTranslation ? null : (
                  <DropdownMenuItem
                    className="text-[12px] whitespace-nowrap"
                    onClick={() => {
                      const sourceLanguage = survey.language === "am" ? "am" : "en";
                      const targetLanguage = sourceLanguage === "en" ? "am" : "en";
                      router.push(
                        `/survey/builder?translateFrom=${survey.id}&translateLanguage=${targetLanguage}`
                      );
                    }}
                  >
                    <LanguagesIcon className="size-4" />
                    {tListActions("translate")}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  className="text-[12px] whitespace-nowrap"
                  onClick={() =>
                    openAssignTargets({
                      id: survey.id,
                      title: surveyTitle,
                    })
                  }
                >
                  <Link2Icon className="size-4" />
                  {tListActions("assign")}
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-[12px] whitespace-nowrap"
                  onClick={() =>
                    router.push(
                      `/survey/${survey.id}/submissions?surveyTitle=${encodeURIComponent(
                        surveyTitle
                      )}&targetType=${encodeURIComponent(survey.targetType || "")}`
                    )
                  }
                >
                  <ClipboardListIcon className="size-4" />
                  {tListActions("viewSubmission")}
                </DropdownMenuItem>
              </>
            );
            const viewerMenuItems = (
              <DropdownMenuItem
                className="text-[12px] whitespace-nowrap"
                onClick={() =>
                  router.push(
                    `/survey/${survey.id}/submissions?surveyTitle=${encodeURIComponent(
                      surveyTitle
                    )}&targetType=${encodeURIComponent(survey.targetType || "")}`
                  )
                }
              >
                <ClipboardListIcon className="size-4" />
                {tListActions("viewSubmission")}
              </DropdownMenuItem>
            );
            return (
            <CommunityCard
              key={survey.id}
              title={surveyTitle}
              status={survey.isActive ? "ACTIVE" : "INACTIVE"}
              onView={() => router.push(`/survey/builder?id=${survey.id}`)}
              onEdit={() => router.push(`/survey/builder?id=${survey.id}`)}
              onDelete={() =>
                setPendingDeleteSurvey({
                  id: survey.id,
                  title: surveyTitle,
                })
              }
              showEditAction={false}
              viewActionLabel={tList("openAction")}
              extraMenuItems={extraMenuItems}
              viewerMenuItems={viewerMenuItems}
            >
              <CardMetaRow icon={LayersIcon} label={tCard("target")}>
                {survey.targetType || "-"}
              </CardMetaRow>
              <CardMetaRow icon={LanguagesIcon} label={tList("languageLabel")}>
                {survey.language === "am"
                  ? tList("languageAmharic")
                  : tList("languageEnglish")}
              </CardMetaRow>
              <CardMetaRow icon={TextIcon} label={tCard("questions")}>
                {questions === 1
                  ? tCard("questionsOne", { count: questions })
                  : tCard("questionsOther", { count: questions })}
              </CardMetaRow>

              <CardMetaRow icon={RefreshCcwDot} label={tCard("version")}>
                {survey.version || "-"}
              </CardMetaRow>

              <CardMetaRow icon={CircleCheckBigIcon} label={tCard("status")}>
                <SurveyStatusBadge status={survey.status} />
              </CardMetaRow>
            </CommunityCard>
            );
          })}
        </div>
      )}

      {surveysQuery.data && surveysQuery.data.totalPages > 1 ? (
        <PaginationRow
          currentPage={surveysQuery.data.currentPage}
          totalPages={surveysQuery.data.totalPages}
          totalElements={surveysQuery.data.totalElements}
          onPrev={() => setPage((prev) => Math.max(1, prev - 1))}
          onNext={() =>
            setPage((prev) =>
              Math.min(surveysQuery.data?.totalPages ?? prev, prev + 1)
            )
          }
        />
      ) : null}

      <SurveyCloneDialog
        open={!!cloneSurveyTarget}
        onOpenChange={(open) => {
          if (!open) setCloneSurveyTarget(null);
        }}
        surveyId={cloneSurveyTarget?.id ?? null}
        originalTitle={cloneSurveyTarget?.title ?? ""}
        originalDescription={cloneSurveyTarget?.description ?? ""}
      />

      <SurveyFiltersDialog
        open={isFilterOpen}
        onOpenChange={setIsFilterOpen}
        applied={appliedFilters}
        onApply={applySurveyFilters}
      />

      <SurveyAssignTargetsDialog
        open={assignTargetsOpen}
        onOpenChange={handleAssignTargetsOpenChange}
        surveyId={assignTargetsSurvey?.id ?? null}
        surveyTitle={assignTargetsSurvey?.title ?? ""}
      />

      <AlertDialog
        open={!!pendingDeleteSurvey}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteSurvey(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tDelete("title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {tDelete.rich("confirm", {
                name: pendingDeleteSurvey?.title ?? "",
                strong: (chunks) => (
                  <span className="font-semibold text-foreground">{chunks}</span>
                ),
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              {tActions("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={async () => {
                if (!pendingDeleteSurvey) return;
                try {
                  const result = await deleteMutation.mutateAsync(pendingDeleteSurvey.id);
                  sileo.success({
                    title: tDelete("toasts.deletedTitle"),
                    description: result.message || tDelete("toasts.deletedMessage"),
                  });
                  setPendingDeleteSurvey(null);
                  await reconcilePageAfterDelete();
                } catch (error) {
                  sileo.error({
                    title: tDelete("toasts.errorTitle"),
                    description:
                      error instanceof Error
                        ? error.message
                        : tValidation("unexpectedError"),
                  });
                }
              }}
            >
              {deleteMutation.isPending
                ? tDelete("submitting")
                : tDelete("submit")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!pendingPublishSurvey}
        onOpenChange={(open) => {
          if (!open) setPendingPublishSurvey(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tPublish("title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {tPublish.rich("confirm", {
                name: pendingPublishSurvey?.title ?? "",
                strong: (chunks) => (
                  <span className="font-semibold text-foreground">{chunks}</span>
                ),
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={publishMutation.isPending}>
              {tActions("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={publishMutation.isPending}
              onClick={async () => {
                if (!pendingPublishSurvey) return;
                try {
                  const result = await publishMutation.mutateAsync(
                    pendingPublishSurvey.id
                  );
                  sileo.success({
                    title: tPublish("toasts.publishedTitle"),
                    description:
                      result.message || tPublish("toasts.publishedMessage"),
                  });
                  setPendingPublishSurvey(null);
                } catch (error) {
                  sileo.error({
                    title: tPublish("toasts.errorTitle"),
                    description:
                      error instanceof Error
                        ? error.message
                        : tValidation("unexpectedError"),
                  });
                }
              }}
            >
              {publishMutation.isPending
                ? tPublish("submitting")
                : tPublish("submit")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

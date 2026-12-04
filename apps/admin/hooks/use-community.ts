"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAllPages } from "@/lib/api/all-pages";

import {
  addClustersToFederation,
  addSHGsToCluster,
  createCluster,
  createFederation,
  createSHG,
  deleteCluster,
  deleteFederation,
  deleteSHG,
  getClusterById,
  getClusters,
  getFederationById,
  getFederations,
  getSHGById,
  getSHGs,
  removeClusterFromFederation,
  removeSHGFromCluster,
  updateCluster,
  updateFederation,
  updateSHG,
  lockSHG,
  unlockSHG,
  bulkLockSHGs,
  bulkUnlockSHGs,
  type ClusterListQuery,
  type ClusterPayload,
  type FederationListQuery,
  type FederationPayload,
  type SHGListQuery,
  type SHGPayload,
  type SHGUpdatePayload,
} from "@/lib/api/community";

function invalidateCommunityQueries(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ["federations"] });
  queryClient.invalidateQueries({ queryKey: ["federation"] });
  queryClient.invalidateQueries({ queryKey: ["clusters"] });
  queryClient.invalidateQueries({ queryKey: ["cluster"] });
  queryClient.invalidateQueries({ queryKey: ["shgs"] });
  queryClient.invalidateQueries({ queryKey: ["shg"] });
}

function invalidateSurveyDependencyQueries(queryClient: ReturnType<typeof useQueryClient>) {
  // Survey target assignment and pending-target tables depend on community entities.
  queryClient.invalidateQueries({ queryKey: ["survey"] });
  queryClient.invalidateQueries({ queryKey: ["survey-assignment"] });
}

// ─── Detail (by-ID) hooks ─────────────────────────────────────────────────────

export function useFederationDetailQuery(id: string | null) {
  return useQuery({
    queryKey: ["federation", id],
    queryFn: () => getFederationById(id!),
    enabled: !!id,
  });
}

export function useClusterDetailQuery(id: string | null) {
  return useQuery({
    queryKey: ["cluster", id],
    queryFn: () => getClusterById(id!),
    enabled: !!id,
  });
}

export function useSHGDetailQuery(id: string | null) {
  return useQuery({
    queryKey: ["shg", id],
    queryFn: () => getSHGById(id!),
    enabled: !!id,
  });
}

// ─── Federation hooks ─────────────────────────────────────────────────────────

export function useFederationsQuery(query: FederationListQuery = {}) {
  return useQuery({
    queryKey: ["federations", query],
    queryFn: () => getFederations(query),
  });
}

export function useAllFederationsQuery() {
  return useQuery({
    queryKey: ["federations", "all-options"],
    queryFn: () => getAllPages(
      (page, pageSize) => getFederations({ page, pageSize }),
      (response) => response.federations
    ),
  });
}

export function useCreateFederationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: FederationPayload) => createFederation(payload),
    onSuccess: () => {
      invalidateCommunityQueries(queryClient);
      invalidateSurveyDependencyQueries(queryClient);
    },
  });
}

export function useUpdateFederationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: FederationPayload }) =>
      updateFederation(id, payload),
    onSuccess: () => {
      invalidateCommunityQueries(queryClient);
      invalidateSurveyDependencyQueries(queryClient);
    },
  });
}

export function useDeleteFederationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteFederation(id),
    onSuccess: () => {
      invalidateCommunityQueries(queryClient);
      invalidateSurveyDependencyQueries(queryClient);
    },
  });
}

export function useAddClustersToFederationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      federationId,
      clusterIds,
    }: {
      federationId: string;
      clusterIds: string[];
    }) => addClustersToFederation(federationId, clusterIds),
    onSuccess: () => {
      invalidateCommunityQueries(queryClient);
      invalidateSurveyDependencyQueries(queryClient);
    },
  });
}

export function useRemoveClusterFromFederationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      federationId,
      clusterId,
    }: {
      federationId: string;
      clusterId: string;
    }) => removeClusterFromFederation(federationId, clusterId),
    onSuccess: () => {
      invalidateCommunityQueries(queryClient);
      invalidateSurveyDependencyQueries(queryClient);
    },
  });
}

// ─── Cluster hooks ────────────────────────────────────────────────────────────

export function useClustersQuery(query: ClusterListQuery = {}) {
  return useQuery({
    queryKey: ["clusters", query],
    queryFn: () => getClusters(query),
  });
}

export function useAllClustersQuery() {
  return useQuery({
    queryKey: ["clusters", "all-options"],
    queryFn: () => getAllPages(
      (page, pageSize) => getClusters({ page, pageSize }),
      (response) => response.clusters
    ),
  });
}

export function useCreateClusterMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ClusterPayload) => createCluster(payload),
    onSuccess: () => {
      invalidateCommunityQueries(queryClient);
      invalidateSurveyDependencyQueries(queryClient);
    },
  });
}

export function useUpdateClusterMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ClusterPayload }) =>
      updateCluster(id, payload),
    onSuccess: () => {
      invalidateCommunityQueries(queryClient);
      invalidateSurveyDependencyQueries(queryClient);
    },
  });
}

export function useDeleteClusterMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCluster(id),
    onSuccess: () => {
      invalidateCommunityQueries(queryClient);
      invalidateSurveyDependencyQueries(queryClient);
    },
  });
}

// ─── SHG hooks ────────────────────────────────────────────────────────────────

export function useSHGsQuery(query: SHGListQuery = {}) {
  return useQuery({
    queryKey: ["shgs", query],
    queryFn: () => getSHGs(query),
  });
}

export function useAllSHGsQuery() {
  return useQuery({
    queryKey: ["shgs", "all-options"],
    queryFn: () => getAllPages(
        (page, pageSize) => getSHGs({ page, pageSize }),
        (response) => response.selfHelpGroups
      ),
  });
}

export function useCreateSHGMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SHGPayload) => createSHG(payload),
    onSuccess: () => {
      invalidateCommunityQueries(queryClient);
      invalidateSurveyDependencyQueries(queryClient);
    },
  });
}

export function useUpdateSHGMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SHGUpdatePayload }) =>
      updateSHG(id, payload),
    onSuccess: () => {
      invalidateCommunityQueries(queryClient);
      invalidateSurveyDependencyQueries(queryClient);
    },
  });
}

export function useDeleteSHGMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteSHG(id),
    onSuccess: () => {
      invalidateCommunityQueries(queryClient);
      invalidateSurveyDependencyQueries(queryClient);
    },
  });
}

export function useAddSHGsToClusterMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ clusterId, shgIds }: { clusterId: string; shgIds: string[] }) =>
      addSHGsToCluster(clusterId, shgIds),
    onSuccess: () => {
      invalidateCommunityQueries(queryClient);
      invalidateSurveyDependencyQueries(queryClient);
    },
  });
}

export function useRemoveSHGFromClusterMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ clusterId, shgId }: { clusterId: string; shgId: string }) =>
      removeSHGFromCluster(clusterId, shgId),
    onSuccess: () => {
      invalidateCommunityQueries(queryClient);
      invalidateSurveyDependencyQueries(queryClient);
    },
  });
}

export function useLockSHGMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => lockSHG(id),
    onSuccess: (_data, id) => {
      invalidateCommunityQueries(queryClient);
      queryClient.invalidateQueries({ queryKey: ["shg", id] });
      invalidateSurveyDependencyQueries(queryClient);
    },
  });
}

export function useUnlockSHGMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => unlockSHG(id),
    onSuccess: (_data, id) => {
      invalidateCommunityQueries(queryClient);
      queryClient.invalidateQueries({ queryKey: ["shg", id] });
      invalidateSurveyDependencyQueries(queryClient);
    },
  });
}

export function useBulkLockSHGsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => bulkLockSHGs(ids),
    onSuccess: () => {
      invalidateCommunityQueries(queryClient);
      invalidateSurveyDependencyQueries(queryClient);
    },
  });
}

export function useBulkUnlockSHGsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => bulkUnlockSHGs(ids),
    onSuccess: () => {
      invalidateCommunityQueries(queryClient);
      invalidateSurveyDependencyQueries(queryClient);
    },
  });
}

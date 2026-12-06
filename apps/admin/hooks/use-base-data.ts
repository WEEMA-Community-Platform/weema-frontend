"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAllPages } from "@/lib/api/all-pages";

import {
  createKebele,
  createReligion,
  createRegion,
  createWoreda,
  createZone,
  deleteKebele,
  deleteReligion,
  deleteRegion,
  deleteWoreda,
  deleteZone,
  getKebeles,
  getReligions,
  getRegions,
  getWoredas,
  getZones,
  type KebeleListQuery,
  type KebelePayload,
  type PaginatedQuery,
  type RegionPayload,
  type WoredaListQuery,
  type WoredaPayload,
  type ZoneListQuery,
  type ZonePayload,
  updateKebele,
  updateReligion,
  updateRegion,
  updateWoreda,
  updateZone,
} from "@/lib/api/base-data";

function invalidateHierarchyQueries(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ["regions"] });
  queryClient.invalidateQueries({ queryKey: ["zones"] });
  queryClient.invalidateQueries({ queryKey: ["woredas"] });
  queryClient.invalidateQueries({ queryKey: ["kebeles"] });
}

export function useRegionsQuery(query: PaginatedQuery = {}) {
  return useQuery({
    queryKey: ["regions", query],
    queryFn: () => getRegions(query),
  });
}

export function useAllRegionsQuery() {
  return useQuery({
    queryKey: ["regions", "all-options"],
    queryFn: () => getAllPages(
      (page, pageSize) => getRegions({ page, pageSize }),
      (response) => response.regions
    ),
  });
}

export function useZonesQuery(query: ZoneListQuery = {}) {
  return useQuery({
    queryKey: ["zones", query],
    queryFn: () => getZones(query),
  });
}

export function useAllZonesQuery(regionId?: string) {
  return useQuery({
    queryKey: ["zones", "all-options", regionId],
    queryFn: () => getAllPages(
      (page, pageSize) => getZones({ page, pageSize, regionId }),
      (response) => response.zones
    ),
  });
}

export function useWoredasQuery(query: WoredaListQuery = {}) {
  return useQuery({
    queryKey: ["woredas", query],
    queryFn: () => getWoredas(query),
  });
}

export function useAllWoredasQuery(zoneId?: string) {
  return useQuery({
    queryKey: ["woredas", "all-options", zoneId],
    queryFn: () => getAllPages(
      (page, pageSize) => getWoredas({ page, pageSize, zoneId }),
      (response) => response.woredas
    ),
  });
}

export function useReligionsQuery(query: PaginatedQuery = {}) {
  return useQuery({
    queryKey: ["religions", query],
    queryFn: () => getReligions(query),
  });
}

export function useAllReligionsQuery() {
  return useQuery({
    queryKey: ["religions", "all-options"],
    queryFn: () => getAllPages(
      (page, pageSize) => getReligions({ page, pageSize }),
      (response) => response.religions
    ),
  });
}

export function useKebelesQuery(query: KebeleListQuery = {}) {
  return useQuery({
    queryKey: ["kebeles", query],
    queryFn: () => getKebeles(query),
  });
}

export function useAllKebelesQuery(woredaId?: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["kebeles", "all-options", woredaId],
    queryFn: () => getAllPages(
      (page, pageSize) => getKebeles({ page, pageSize, woredaId }),
      (response) => response.kebeles
    ),
    enabled: options?.enabled ?? true,
  });
}

export function useCreateRegionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: RegionPayload) => createRegion(payload),
    onSuccess: () => {
      invalidateHierarchyQueries(queryClient);
    },
  });
}

export function useUpdateRegionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: RegionPayload }) =>
      updateRegion(id, payload),
    onSuccess: () => {
      invalidateHierarchyQueries(queryClient);
    },
  });
}

export function useDeleteRegionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteRegion(id),
    onSuccess: () => {
      invalidateHierarchyQueries(queryClient);
    },
  });
}

export function useCreateZoneMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ZonePayload) => createZone(payload),
    onSuccess: () => {
      invalidateHierarchyQueries(queryClient);
    },
  });
}

export function useUpdateZoneMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ZonePayload }) =>
      updateZone(id, payload),
    onSuccess: () => {
      invalidateHierarchyQueries(queryClient);
    },
  });
}

export function useDeleteZoneMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteZone(id),
    onSuccess: () => {
      invalidateHierarchyQueries(queryClient);
    },
  });
}

export function useCreateWoredaMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: WoredaPayload) => createWoreda(payload),
    onSuccess: () => {
      invalidateHierarchyQueries(queryClient);
    },
  });
}

export function useUpdateWoredaMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: WoredaPayload }) =>
      updateWoreda(id, payload),
    onSuccess: () => {
      invalidateHierarchyQueries(queryClient);
    },
  });
}

export function useDeleteWoredaMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteWoreda(id),
    onSuccess: () => {
      invalidateHierarchyQueries(queryClient);
    },
  });
}

export function useCreateReligionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: RegionPayload) => createReligion(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["religions"] });
    },
  });
}

export function useUpdateReligionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: RegionPayload }) =>
      updateReligion(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["religions"] });
    },
  });
}

export function useDeleteReligionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteReligion(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["religions"] });
    },
  });
}

export function useCreateKebeleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: KebelePayload) => createKebele(payload),
    onSuccess: () => {
      invalidateHierarchyQueries(queryClient);
    },
  });
}

export function useUpdateKebeleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: KebelePayload }) =>
      updateKebele(id, payload),
    onSuccess: () => {
      invalidateHierarchyQueries(queryClient);
    },
  });
}

export function useDeleteKebeleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteKebele(id),
    onSuccess: () => {
      invalidateHierarchyQueries(queryClient);
    },
  });
}


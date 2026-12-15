"use client";
import dynamic from "next/dynamic";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

const sectionLoader = () => <GlobalLoader variant="section" label="Loading chart…" />;

export const LazyRegistrationsChart = dynamic(
  () => import("./charts").then((mod) => mod.RegistrationsChart),
  { loading: sectionLoader, ssr: false },
);

export const LazyAttemptsChart = dynamic(
  () => import("./charts").then((mod) => mod.AttemptsChart),
  { loading: sectionLoader, ssr: false },
);

export const LazyScoreDistributionChart = dynamic(
  () => import("./charts").then((mod) => mod.ScoreDistributionChart),
  { loading: sectionLoader, ssr: false },
);

export const LazyContentDistributionChart = dynamic(
  () => import("./charts").then((mod) => mod.ContentDistributionChart),
  { loading: sectionLoader, ssr: false },
);

export const LazyAccuracyBarChart = dynamic(
  () => import("./charts").then((mod) => mod.AccuracyBarChart),
  { loading: sectionLoader, ssr: false },
);

export const LazyUserPerformanceTrendChart = dynamic(
  () => import("./charts").then((mod) => mod.UserPerformanceTrendChart),
  { loading: sectionLoader, ssr: false },
);


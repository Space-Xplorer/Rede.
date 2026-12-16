import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "@/components/Layout";
import TodayPage from "@/pages/Today";
import OpportunitiesPage from "@/pages/Opportunities";
import JobDetailPage from "@/pages/JobDetail";
import ApplicationsPage from "@/pages/Applications";
import TasksPage from "@/pages/Tasks";

const HabitsPage = lazy(() => import("@/pages/Habits"));
const SkillsPage = lazy(() => import("@/pages/Skills"));
const NewsPage = lazy(() => import("@/pages/News"));
const CalendarPage = lazy(() => import("@/pages/Calendar"));
const ProfilePage = lazy(() => import("@/pages/Profile"));
const SettingsPage = lazy(() => import("@/pages/Settings"));

const RouteFallback = () => (
  <div className="py-12 text-center text-xs text-[var(--color-muted)]">Loading…</div>
);

export default function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/today" replace />} />
          <Route path="today" element={<TodayPage />} />
          <Route path="opportunities" element={<OpportunitiesPage />} />
          <Route path="opportunities/:id" element={<JobDetailPage />} />
          <Route path="applications" element={<ApplicationsPage />} />
          <Route path="tasks" element={<TasksPage />} />
          <Route path="habits" element={<HabitsPage />} />
          <Route path="skills" element={<SkillsPage />} />
          <Route path="news" element={<NewsPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/today" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

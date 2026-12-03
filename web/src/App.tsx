import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "@/components/Layout";
import TodayPage from "@/pages/Today";
import OpportunitiesPage from "@/pages/Opportunities";
import JobDetailPage from "@/pages/JobDetail";
import ApplicationsPage from "@/pages/Applications";
import TasksPage from "@/pages/Tasks";

// Placeholder screens for later slices
const Placeholder = ({ name }: { name: string }) => (
  <div className="py-16 text-center text-[var(--color-muted)]">
    <p className="text-sm uppercase tracking-widest mb-2">Coming next</p>
    <h1 className="font-serif text-3xl text-[var(--color-ink)]">{name}</h1>
    <p className="mt-3 text-sm">This screen will be built in a future slice.</p>
  </div>
);

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/today" replace />} />
        <Route path="today" element={<TodayPage />} />
        <Route path="opportunities" element={<OpportunitiesPage />} />
        <Route path="opportunities/:id" element={<JobDetailPage />} />
        <Route path="applications" element={<ApplicationsPage />} />
        <Route path="tasks" element={<TasksPage />} />
        <Route path="habits" element={<Placeholder name="Habits" />} />
        <Route path="skills" element={<Placeholder name="Skills" />} />
        <Route path="news" element={<Placeholder name="News" />} />
        <Route path="calendar" element={<Placeholder name="Calendar" />} />
        <Route path="profile" element={<Placeholder name="Profile & Resume" />} />
        <Route path="settings" element={<Placeholder name="Settings" />} />
        <Route path="*" element={<Navigate to="/today" replace />} />
      </Route>
    </Routes>
  );
}

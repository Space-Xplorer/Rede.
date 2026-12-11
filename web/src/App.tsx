import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "@/components/Layout";
import TodayPage from "@/pages/Today";
import OpportunitiesPage from "@/pages/Opportunities";
import JobDetailPage from "@/pages/JobDetail";
import ApplicationsPage from "@/pages/Applications";
import TasksPage from "@/pages/Tasks";
import { Card, PageHeader } from "@/components/ui";

const Placeholder = ({
  name,
  subtitle,
}: {
  name: string;
  subtitle: string;
}) => (
  <div>
    <PageHeader eyebrow="Post-V1 · Planned" title={name} subtitle={subtitle} />
    <Card className="p-8 text-center">
      <p className="text-sm text-[var(--color-muted)] max-w-md mx-auto">
        This workspace screen is part of the Rede. v2 architecture and will be
        activated in a post-V1 milestone.
      </p>
    </Card>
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
        <Route
          path="habits"
          element={
            <Placeholder
              name="Habits"
              subtitle="Weekly tracking grid (Done, Missed, Paused, Open) and calm streaks."
            />
          }
        />
        <Route
          path="skills"
          element={
            <Placeholder
              name="Skills"
              subtitle="Skill evidence overview and upskilling goals linked to Tasks."
            />
          }
        />
        <Route
          path="news"
          element={
            <Placeholder
              name="News"
              subtitle="Bounded career reading cards and on-demand Daily Digest."
            />
          }
        />
        <Route
          path="calendar"
          element={
            <Placeholder
              name="Calendar"
              subtitle="Task scheduled_for dates and application follow_up_date reminders."
            />
          }
        />
        <Route
          path="profile"
          element={
            <Placeholder
              name="Profile"
              subtitle="Structured view of profile.yaml (education, skills, projects, targets)."
            />
          }
        />
        <Route
          path="settings"
          element={
            <Placeholder
              name="Settings"
              subtitle="Source status (Adzuna), LLM status (Groq), JSON export, and demo controls."
            />
          }
        />
        <Route path="*" element={<Navigate to="/today" replace />} />
      </Route>
    </Routes>
  );
}

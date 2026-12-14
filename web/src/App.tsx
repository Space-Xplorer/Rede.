import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "@/components/Layout";
import TodayPage from "@/pages/Today";
import OpportunitiesPage from "@/pages/Opportunities";
import JobDetailPage from "@/pages/JobDetail";
import ApplicationsPage from "@/pages/Applications";
import TasksPage from "@/pages/Tasks";
import HabitsPage from "@/pages/Habits";
import SkillsPage from "@/pages/Skills";
import NewsPage from "@/pages/News";
import CalendarPage from "@/pages/Calendar";
import ProfilePage from "@/pages/Profile";
import SettingsPage from "@/pages/Settings";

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
        <Route path="habits" element={<HabitsPage />} />
        <Route path="skills" element={<SkillsPage />} />
        <Route path="news" element={<NewsPage />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/today" replace />} />
      </Route>
    </Routes>
  );
}

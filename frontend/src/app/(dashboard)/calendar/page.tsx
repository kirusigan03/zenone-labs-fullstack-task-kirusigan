import { TaskCalendar } from "@/features/tasks/components/task-calendar";

export default function CalendarPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
          Calendar
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Visualize task due dates across the month and schedule upcoming work.
        </p>
      </div>

      <TaskCalendar />
    </div>
  );
}

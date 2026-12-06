import Link from "next/link";

type View = "chat" | "tasks";

const VIEWS: { view: View; label: string; href: string }[] = [
  { view: "chat", label: "Chat", href: "/chat" },
  { view: "tasks", label: "Tasks", href: "/tasks" },
];

// The same tasks, two ways to work through them. Shown in both headers.
export function ViewSwitcher({ current }: { current: View }) {
  return (
    <nav aria-label="Switch view" className="inline-flex flex-shrink-0 p-1 bg-[var(--gray-100)] rounded-full">
      {VIEWS.map(({ view, label, href }) => (
        <Link
          key={view}
          href={href}
          aria-current={current === view ? "page" : undefined}
          className={`px-3.5 py-2 text-sm font-medium leading-none rounded-full ${
            current === view
              ? "bg-white text-[var(--gray-900)] shadow-[var(--shadow-sm)]"
              : "text-[var(--gray-600)] hover:text-[var(--gray-900)]"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

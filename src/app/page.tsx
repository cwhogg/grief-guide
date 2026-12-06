"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useUser } from "@/hooks/useUser";

export default function Home() {
  const router = useRouter();
  const { profile, isLoading, initialize } = useUser();

  useEffect(() => {
    initialize();
  }, [initialize]);

  // Returning visitors go straight to their chat. Everyone else sees the
  // landing page and chooses "Get Started" themselves.
  useEffect(() => {
    if (!isLoading && profile?.onboarding_completed) {
      router.push("/chat");
    }
  }, [isLoading, profile, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen min-h-[100dvh] flex items-center justify-center bg-[var(--background)]">
        <div className="text-[var(--foreground-muted)]">Loading...</div>
      </div>
    );
  }

  // Landing page
  return (
    <main className="min-h-screen min-h-[100dvh] bg-[var(--background)]">
      {/* Hero Section */}
      <div className="max-w-4xl mx-auto px-5 py-16 sm:py-24">
        <div className="text-center">
          <h1 className="text-4xl sm:text-5xl font-semibold text-[var(--gray-900)] mb-6">
            Grief Guide
          </h1>
          <p className="text-xl text-[var(--gray-600)] mb-4 max-w-2xl mx-auto">
            A clear list of what needs to be done, and help doing it.
          </p>
          <p className="text-lg text-[var(--gray-500)] mb-10 max-w-xl mx-auto">
            When a parent dies, there&apos;s a lot to handle while you&apos;re grieving. Grief Guide shows you what to do and helps you get through it, one task at a time.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/onboarding"
              className="btn btn-primary"
            >
              Get Started
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="mt-20 grid md:grid-cols-3 gap-8">
          <div className="card">
            <div className="w-12 h-12 bg-[var(--primary-100)] rounded-[var(--radius-md)] flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-[var(--primary-600)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
            <h3 className="font-semibold text-[var(--gray-900)] mb-2">Know what to do next</h3>
            <p className="text-[var(--gray-600)] text-sm">
              A task list built for your situation: death certificates, notifying people, dealing with banks. See what matters now and what can wait.
            </p>
          </div>

          <div className="card">
            <div className="w-12 h-12 bg-[var(--accent-400)]/10 rounded-[var(--radius-md)] flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-[var(--accent-600)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="font-semibold text-[var(--gray-900)] mb-2">Get each task done</h3>
            <p className="text-[var(--gray-600)] text-sm">
              Every task explains why it matters, what you&apos;ll need, and what to say when you call. Check things off as you go.
            </p>
          </div>

          <div className="card">
            <div className="w-12 h-12 bg-blue-100 rounded-[var(--radius-md)] flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h3 className="font-semibold text-[var(--gray-900)] mb-2">Find the right people</h3>
            <p className="text-[var(--gray-600)] text-sm">
              When a task needs a lawyer, accountant, or counselor, Grief Guide shows you where to find a good one.
            </p>
          </div>
        </div>

        {/* Chat, as a supporting feature */}
        <div className="mt-16 text-center">
          <p className="text-[var(--gray-600)]">
            Have a question along the way? Ask anything in the chat, anytime.
          </p>
          <p className="text-[var(--gray-500)] text-sm mt-2">
            You don&apos;t have to figure this out alone.
          </p>
        </div>
      </div>

      {/* Crisis Footer */}
      <footer className="border-t border-[var(--gray-200)] py-6 safe-area-bottom">
        <div className="max-w-4xl mx-auto px-5 text-center">
          <p className="text-sm text-[var(--gray-500)] mb-2">
            In crisis or need immediate support?
          </p>
          <div className="flex items-center justify-center gap-4 text-sm">
            <a href="tel:988" className="text-[var(--purple-main)] hover:underline font-medium">
              Call or text 988
            </a>
            <span className="text-[var(--gray-300)]">|</span>
            <a
              href="https://988lifeline.org/chat/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--purple-main)] hover:underline font-medium"
            >
              Chat online
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import {
  ProfileSkeleton,
  ProfileView,
} from "@/app/components/profile-view";

export const metadata: Metadata = {
  title: "Мой профиль",
  description: "Ваш профиль в Pulse.",
};

export default function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileView searchParams={searchParams} />
    </Suspense>
  );
}

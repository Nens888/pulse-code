import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileSkeleton, ProfileView } from "@/app/components/profile-view";

type PageProps = {
  params: Promise<{ username: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = {
  title: "Профиль",
  description: "Профиль пользователя Pulse.",
};

export default function PublicProfilePage({
  params,
  searchParams,
}: PageProps) {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfilePageContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ProfilePageContent({
  params,
  searchParams,
}: PageProps) {
  const { username } = await params;

  return <ProfileView username={username} searchParams={searchParams} />;
}

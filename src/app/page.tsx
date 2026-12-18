import { PublicPortal } from "@/components/PublicPortal";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ submission?: string; token?: string }>;
}) {
  const params = await searchParams;
  return (
    <PublicPortal
      initialSubmission={params.submission}
      initialToken={params.token}
    />
  );
}

/**
 * News — 10 curated CS, AI, and Science articles from DEV Community,
 * Substack engineering/AI feeds, and arXiv CS.AI, ranked by profile.yaml.
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, RefreshCw } from "lucide-react";
import { newsApi, safeHttpUrl } from "@/lib/api";
import { Button, Card, EmptyState, PageHeader, Pill } from "@/components/ui";

export default function NewsPage() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["news"],
    queryFn: () => newsApi.list(),
  });

  const refreshNews = useMutation({
    mutationFn: () => newsApi.refresh(),
    onSuccess: (res) => {
      qc.setQueryData(["news"], res);
    },
  });

  const items = data?.items ?? [];

  return (
    <div>
      <PageHeader
        eyebrow="Focused Reading · Max 10"
        title="News"
        subtitle="Up to 10 CS, AI, and Science articles from DEV Community, Substack, and arXiv ranked against your profile."
        actions={
          <Button
            variant="primary"
            disabled={refreshNews.isPending}
            onClick={() => refreshNews.mutate()}
          >
            <RefreshCw
              className={`w-4 h-4 ${refreshNews.isPending ? "animate-spin" : ""}`}
            />
            {refreshNews.isPending ? "Fetching…" : "Refresh 10 picks"}
          </Button>
        }
      />

      {refreshNews.isError && (
        <div className="mb-4 rounded-xl bg-[var(--color-amber-soft)] text-[var(--color-amber)] px-4 py-2.5 text-xs font-medium">
          Could not fetch news right now. Check your network connection and try again.
        </div>
      )}

      {isLoading ? (
        <p className="text-sm text-[var(--color-muted)] py-8">Loading news…</p>
      ) : items.length === 0 ? (
        <EmptyState
          title="No articles cached yet"
          description="Click Refresh 10 picks to fetch relevant CS, AI, and Science articles from DEV Community, Substack, and arXiv."
        />
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.url}>
              <Card className="p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Pill tone="accent">{item.source}</Pill>
                    {item.reading_time_minutes && (
                      <Pill tone="neutral" mono>
                        {item.reading_time_minutes} min read
                      </Pill>
                    )}
                    <Pill tone="neutral" mono>
                      Fit {item.relevance_score}
                    </Pill>
                  </div>
                  {safeHttpUrl(item.url) && (
                    <a
                      href={safeHttpUrl(item.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-green)] hover:underline"
                    >
                      Read article <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <h2 className="font-serif text-lg text-[var(--color-ink)] leading-snug">
                  {item.title}
                </h2>

                {item.summary && (
                  <p className="text-xs text-[var(--color-muted)] mt-1.5 line-clamp-2">
                    {item.summary}
                  </p>
                )}

                {item.relevance_reason && (
                  <p className="text-xs text-[var(--color-green)] mt-2">
                    {item.relevance_reason}
                  </p>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

import { useState } from "react";
import { AlertCircle, ChevronDown } from "lucide-react";

export default function OverviewTab({ loading, error, data }) {
  const [open, setOpen] = useState({
    filled: true,
    created: true,
    uploaded: true,
    risks: true,
    recs: true,
  });
  const toggle = (key) => setOpen((s) => ({ ...s, [key]: !s[key] }));

  const len = (v) => (Array.isArray(v) ? v.length : 0);
  const filledCount =
    len(data?.what_needs_to_be_filled) ||
    len(data?.whatNeedsToBeFilled) ||
    len(data?.questions) ||
    len(data?.qa) ||
    len(data?.generated_answers) ||
    len(data?.what_needs_to_be_filled_answers);
  const createdCount =
    len(data?.what_needs_to_be_created) ||
    len(data?.whatNeedsToBeCreated) ||
    len(data?.requirements_map);
  const uploadedCount =
    len(data?.what_needs_to_be_uploaded) ||
    len(data?.whatNeedsToBeUploaded);
  const risksCount =
    len(data?.risks_red_flags_exclusions) ||
    len(data?.risksRedFlagsExclusions);
  const recsCount =
    len(data?.response_strategy_recommendations) ||
    len(data?.responseStrategyRecommendations);
  return (
    <div className="space-y-4">
      {loading && !data && (
        <div className="flex justify-center items-center py-8">
          <div className="w-8 h-8 border-2 border-gray-300 border-t-transparent rounded-full animate-spin" />
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 text-red-600 text-sm">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}
      {data && !error && (
        <div className="bg-card-highlight p-4 rounded-lg border border-border">
          <h3 className="font-semibold text-foreground mb-3">Output</h3>
          {/* <p className="text-muted-foreground mb-4">
            A clear <span className="text-primary font-medium">AI-generated Requirements Map</span>, including:
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="text-primary mt-1">•</span>
              What needs to be filled ({filledCount})
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-1">•</span>
              What needs to be created ({createdCount})
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-1">•</span>
              What needs to be uploaded ({uploadedCount})
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-1">•</span>
              Risks, red flags, exclusions ({risksCount})
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-1">•</span>
              Response strategy recommendation ({recsCount})
            </li>
          </ul> */}
          <div className="mt-6 space-y-4">
            <section className="border border-border rounded-md">
              <button className="w-full px-3 py-2 font-medium flex items-center justify-between" onClick={() => toggle("filled")}>
                <span>What needs to be filled</span>
                <ChevronDown className={`${open.filled ? "rotate-180" : "rotate-0"} transition-transform w-4 h-4`} />
              </button>
              {open.filled && (
                <div className="px-4 pb-3">
                  {data?.what_needs_to_be_filled?.length ? (
                    <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                      {data.what_needs_to_be_filled.map((item, idx) => (
                        <li key={`filled-${idx}`}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No items found.</p>
                  )}
                </div>
              )}
            </section>

            <section className="border border-border rounded-md">
              <button className="w-full px-3 py-2 font-medium flex items-center justify-between" onClick={() => toggle("created")}>
                <span>What needs to be created</span>
                <ChevronDown className={`${open.created ? "rotate-180" : "rotate-0"} transition-transform w-4 h-4`} />
              </button>
              {open.created && (
                <div className="px-4 pb-3">
                  {data?.what_needs_to_be_created?.length ? (
                    <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                      {data.what_needs_to_be_created.map((item, idx) => (
                        <li key={`created-${idx}`}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No items found.</p>
                  )}
                </div>
              )}
            </section>

            <section className="border border-border rounded-md">
              <button className="w-full px-3 py-2 font-medium flex items-center justify-between" onClick={() => toggle("uploaded")}>
                <span>What needs to be uploaded</span>
                <ChevronDown className={`${open.uploaded ? "rotate-180" : "rotate-0"} transition-transform w-4 h-4`} />
              </button>
              {open.uploaded && (
                <div className="px-4 pb-3">
                  {data?.what_needs_to_be_uploaded?.length ? (
                    <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                      {data.what_needs_to_be_uploaded.map((item, idx) => (
                        <li key={`uploaded-${idx}`}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No items found.</p>
                  )}
                </div>
              )}
            </section>

            <section className="border border-border rounded-md">
              <button className="w-full px-3 py-2 font-medium flex items-center justify-between" onClick={() => toggle("risks")}>
                <span>Risks, red flags, exclusions</span>
                <ChevronDown className={`${open.risks ? "rotate-180" : "rotate-0"} transition-transform w-4 h-4`} />
              </button>
              {open.risks && (
                <div className="px-4 pb-3">
                  {data?.risks_red_flags_exclusions?.length ? (
                    <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                      {data.risks_red_flags_exclusions.map((item, idx) => (
                        <li key={`risk-${idx}`}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No items found.</p>
                  )}
                </div>
              )}
            </section>

            <section className="border border-border rounded-md">
              <button className="w-full px-3 py-2 font-medium flex items-center justify-between" onClick={() => toggle("recs")}>
                <span>Response strategy recommendations</span>
                <ChevronDown className={`${open.recs ? "rotate-180" : "rotate-0"} transition-transform w-4 h-4`} />
              </button>
              {open.recs && (
                <div className="px-4 pb-3">
                  {data?.response_strategy_recommendations?.length ? (
                    <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                      {data.response_strategy_recommendations.map((item, idx) => (
                        <li key={`rec-${idx}`}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No items found.</p>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

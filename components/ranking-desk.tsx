"use client";

import { useState } from "react";
import { ListButton, Pill } from "@/components/app-shell";
import { CATEGORY_WEIGHTS, INTENTS, QUERY_WEIGHT, rank, type Intent } from "@/lib/rank";
import { PROJECT_CATEGORIES } from "@/lib/related-projects";

const CATALOG_SIZE = PROJECT_CATEGORIES.reduce((sum, category) => sum + category.projects.length, 0);
const PICKS = 5;
/** The opening view. Two keywords make the top picks score differently, and each row shows which signal scored it. */
const DEFAULT_INTENT: Intent = "make";
const DEFAULT_QUERY = "json encoder";

/** The interactive desk: briefs in the sidebar, keywords in the head, the ranked picks in the list. */
export function RankingDesk() {
  const [intent, setIntent] = useState<Intent>(DEFAULT_INTENT);
  const [query, setQuery] = useState(DEFAULT_QUERY);
  const active = INTENTS.find((item) => item.id === intent) ?? INTENTS[0];
  // Every match is ranked so a tie can say how many projects share a score; only the first PICKS are shown.
  const ranked = rank(intent, query, Number.POSITIVE_INFINITY);
  const results = ranked.slice(0, PICKS);
  const keywords = query.trim();

  return (
    <div className="as-body">
      <nav className="as-side" aria-label="Briefs">
        <h2>Briefs</h2>
        <ul className="as-lists">
          {INTENTS.map((item) => (
            <ListButton key={item.id} label={item.label} count={rank(item.id, query, Number.POSITIVE_INFINITY).length} current={item.id === intent} onSelect={() => setIntent(item.id)} />
          ))}
        </ul>
        <p className="rd-side-note">The brief changes the weights. The catalog of {CATALOG_SIZE} projects stays the same.</p>
      </nav>

      <main id="main" tabIndex={-1} className="as-main">
        <div className="as-head">
          <div>
            <h1>{active.brief}</h1>
            <p>Top {results.length} for {active.label.toLowerCase()}{keywords ? <> with “{keywords}”</> : null} · ranked by hand-set rules, not a model</p>
          </div>
          <div className="as-tools">
            <label className="as-search">
              <span className="as-sr">Keywords</span>
              <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Keywords, e.g. json" />
            </label>
          </div>
        </div>

        <div aria-live="polite">
          {results.length === 0 ? (
            <div className="as-list as-empty">
              <strong>Nothing matches “{keywords}”</strong>
              No project in the catalog fits this brief with those keywords. Try fewer words, or{" "}
              <button type="button" className="as-plain" onClick={() => setQuery("")}>clear the keywords</button>
            </div>
          ) : (
            <ol className="as-list" role="list" aria-label={`Picks for ${active.label.toLowerCase()}`}>
              {results.map((item, index) => {
                const sharing = ranked.filter((other) => other.score === item.score).length;
                return (
                  <li key={item.project.slug} className="as-row rd-row" data-place={index < 3 ? index + 1 : undefined}>
                    <span className="rd-rank"><span className="as-sr">Rank </span>{index + 1}</span>
                    <div>
                      <h3><a href={item.project.url}>{item.project.name}</a></h3>
                      <p className="rd-desc">{item.project.description}</p>
                      <p className="rd-cat">{item.category}</p>
                      <ul className="rd-why" role="list" aria-label={`Signals for ${item.project.name}`}>
                        {item.breakdown.map((signal) => (
                          <li key={signal.signal}>{signal.detail}<span>+{signal.points}</span></li>
                        ))}
                      </ul>
                      <p className="rd-sum">Total: {item.breakdown.map((signal) => signal.points).join(" + ")} = {item.score}</p>
                      {sharing > 1 ? <p className="rd-tie">Tied at {item.score} with {sharing - 1} other{sharing - 1 === 1 ? "" : "s"}; listed A to Z.</p> : null}
                    </div>
                    <Pill tone="grey">Score {item.score}</Pill>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <section className="as-section" aria-labelledby="how-title">
          <h2 id="how-title" className="as-section-title">How a score is made</h2>
          <ul className="as-list" role="list">
            <li className="as-row">
              <div>
                <h3>Category weight, 0 to 3</h3>
                <p>For {active.label.toLowerCase()}: {PROJECT_CATEGORIES.map((category) => `${category.label} ${CATEGORY_WEIGHTS[category.id]?.[intent] ?? 0}`).join(" · ")}.</p>
              </div>
            </li>
            <li className="as-row">
              <div>
                <h3>Keywords, +{QUERY_WEIGHT} each</h3>
                <p>Every distinct keyword found in a project&apos;s name, category or slug adds {QUERY_WEIGHT} points.</p>
              </div>
            </li>
            <li className="as-row">
              <div>
                <h3>Total and ties</h3>
                <p>A pick&apos;s score is the sum of its signals, shown under its description. Projects with the same score are listed A to Z by name, and the row says so.</p>
              </div>
            </li>
          </ul>
          <p className="as-note">Deterministic rules over a fixed catalog: no machine-learning model, no tracking and no personal data.</p>
        </section>
      </main>
    </div>
  );
}

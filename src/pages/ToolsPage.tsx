import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { AdSlot } from '../components/monetization/AdSlot';
import { SeoHead } from '../components/seo/SeoHead';
import { Button } from '../components/ui/Button';
import { ToolCard } from '../components/ui/ToolCard';
import { TOOL_CATEGORIES, TOOLS, type ToolCategory } from '../config/tools';

export function ToolsPage() {
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | 'all'>('all');
  const [query, setQuery] = useState('');

  const filteredTools = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      const matchesCategory =
        selectedCategory === 'all' || tool.category === selectedCategory;
      const matchesQuery = !normalized || tool.name.toLowerCase().includes(normalized);
      return matchesCategory && matchesQuery;
    });
  }, [selectedCategory, query]);

  const resetFilters = () => {
    setSelectedCategory('all');
    setQuery('');
  };

  return (
    <>
      <SeoHead
        title="All PDF Tools — Merge, Split, Compress, OCR & Convert"
        description="Browse all DocuSmart online PDF tools: merge, split, compress, rotate, watermark, page numbers, image to PDF, OCR, and Word conversions."
        canonicalPath="/tools"
      />
      <section className="bg-slate-50/60 py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            All PDF Tools
          </h1>
          <p className="mt-3 text-base text-slate-600">
            Browse the complete DocuSmart toolkit ({TOOLS.length} tools). Select any tool to open
            its workspace.
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Tool categories">
            {TOOL_CATEGORIES.map((category) => {
              const active = selectedCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category.id)}
                  className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                    active
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {category.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tools by name..."
              aria-label="Search tools by name"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>
        </div>

        {/* Tools Grid */}
        {filteredTools.length > 0 ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {filteredTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        ) : (
          <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <p className="font-display text-base font-semibold text-slate-900">
              No matching PDF tools found
            </p>
            <p className="mt-1 text-sm text-slate-600">
              No tools matched "{query}" in the selected category.
            </p>
            <div className="mt-5">
              <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                Clear filters
              </Button>
            </div>
          </div>
        )}

        <AdSlot placement="tools-directory-banner" className="mt-10" />
      </div>
    </section>
    </>
  );
}

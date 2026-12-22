// Loads the site's data files.
export const loadNews = () => fetch("news.json", { cache: "no-store" }).then(r => r.json());

// used if categories.json is missing or broken, so the news still shows
const FALLBACK = [["aviation", "Aviation"], ["defence", "Defence"], ["technology", "Technology"],
                  ["general", "General"], ["bulgaria", "Bulgaria"]].map(([key, label]) => ({ key, label }));

export const loadCategories = () => fetch("categories.json")
  .then(r => r.json())
  .then(({ categories }) => {
    if (!categories.length || !categories.every(c => c.key && c.label)) throw new Error("bad categories.json");
    return categories.sort((a, b) => a.order - b.order);
  })
  .catch(() => FALLBACK);

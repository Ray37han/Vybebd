import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { LuUpload, LuCheck, LuTrash2, LuArrowRight } from 'react-icons/lu';
import { adminAPI, categoriesAPI } from '../../api';
import { ALL_PRODUCT_CATEGORIES } from '../../constants/categories';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import toast from 'react-hot-toast';

const STAGES = { UPLOAD: 'upload', PREVIEW: 'preview', IMPORTING: 'importing', DONE: 'done' };

const CATEGORY_KEYWORDS = {
  bikes: ['bike', 'motorcycle', 'ducati', 'yamaha', 'kawasaki'],
  'sports-cars': ['sports-car', 'lamborghini', 'ferrari', 'porsche'],
  cars: ['car', 'jdm', 'nissan', 'bmw', 'mercedes', 'audi'],
  football: ['football', 'soccer', 'messi', 'ronaldo', 'neymar', 'mbappe'],
  f1: ['f1', 'formula-1', 'hamilton', 'verstappen', 'leclerc'],
  anime: ['anime', 'manga', 'naruto', 'one-piece', 'aot', 'jujutsu'],
  movies: ['movie', 'cinema', 'star-wars', 'interstellar', 'godfather'],
  'tv-series': ['tv-series', 'breaking-bad', 'stranger-things', 'peaky'],
  music: ['music', 'travis', 'kanye', 'eminem', 'drake'],
  games: ['game', 'valorant', 'elden-ring', 'cyberpunk', 'gta'],
  'cat-posters': ['cat-poster', 'cat', 'kitten', 'neko'],
  'hyper-beast': ['hyper-beast', 'hyperbeast', 'neon-beast'],
};

function parseFilename(filename) {
  const clean = filename
    .replace(/\.[^/.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.replace(/\b\w/g, (c) => c.toUpperCase()) || 'Untitled Poster';
}

function detectCategory(filename) {
  const norm = filename.toLowerCase();
  for (const [cat, kws] of Object.entries(CATEGORY_KEYWORDS)) {
    if (kws.some((kw) => norm.includes(kw))) return cat;
  }
  return 'other';
}

export default function BulkImport() {
  const [stage, setStage] = useState(STAGES.UPLOAD);
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState(null);
  const [globalCategory, setGlobalCategory] = useState('');
  const [globalBasePrice, setGlobalBasePrice] = useState('');
  const [globalOriginalPrice, setGlobalOriginalPrice] = useState('');
  const [dbCategorySlugs, setDbCategorySlugs] = useState([]);
  const fileInputRef = useRef(null);

  useEffect(() => {
    categoriesAPI
      .getAdminAll()
      .catch(() => categoriesAPI.getAll())
      .then((res) => {
        const slugs = (res?.data || []).map((c) => c.slug).filter(Boolean);
        setDbCategorySlugs(slugs);
      })
      .catch(() => {});
  }, []);

  const categoryOptions = useMemo(
    () => Array.from(new Set([...dbCategorySlugs, ...ALL_PRODUCT_CATEGORIES])),
    [dbCategorySlugs]
  );

  const addFiles = useCallback((incoming) => {
    const valid = [...incoming].filter((f) => ['image/jpeg', 'image/png', 'image/webp'].includes(f.type));
    setFiles((prev) => {
      const seen = new Set(prev.map((f) => f.name + f.size));
      const unique = valid.filter((f) => !seen.has(f.name + f.size));
      return [...prev, ...unique].slice(0, 50);
    });
  }, []);

  const handlePreview = () => {
    if (!files.length) return toast.error('Select artwork files first');
    const generated = files.map((f) => {
      const cat = globalCategory || detectCategory(f.name);
      return {
        filename: f.name,
        title: parseFilename(f.name),
        category: cat,
        basePrice: globalBasePrice ? Number(globalBasePrice) : 470,
        originalPrice: globalOriginalPrice ? Number(globalOriginalPrice) : 625,
        description: `300 GSM archival ${cat.replace(/-/g, ' ')} poster — ${parseFilename(f.name)}`,
      };
    });
    setPreviews(generated);
    setStage(STAGES.PREVIEW);
  };

  const handleImport = async () => {
    if (!files.length) return;
    setStage(STAGES.IMPORTING);
    setProgress(0);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('images', f));
      const overrides = {};
      previews.forEach((p, i) => {
        overrides[i] = {
          title: p.title,
          category: p.category,
          basePrice: p.basePrice,
          originalPrice: p.originalPrice,
          description: p.description,
        };
      });
      fd.append('overrides', JSON.stringify(overrides));
      if (globalCategory) fd.append('category', globalCategory);
      if (globalBasePrice) fd.append('basePrice', globalBasePrice);
      if (globalOriginalPrice) fd.append('originalPrice', globalOriginalPrice);

      const res = await adminAPI.bulkImport(fd, (e) => {
        if (e.total) setProgress(Math.round((e.loaded * 100) / e.total));
      });
      setResults(res.data);
      setStage(STAGES.DONE);
      toast.success(`Imported ${res.data?.success?.length || 0} products`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Bulk import failed');
      setStage(STAGES.PREVIEW);
    }
  };

  const resetAll = () => {
    setFiles([]);
    setPreviews([]);
    setResults(null);
    setProgress(0);
    setStage(STAGES.UPLOAD);
  };

  return (
    <div className="space-y-6">
      {/* 4-Step Wizard Indicator */}
      <div className="grid grid-cols-4 border border-subtle bg-surface">
        {[
          { id: STAGES.UPLOAD, label: '01 · Upload' },
          { id: STAGES.PREVIEW, label: '02 · Validate' },
          { id: STAGES.IMPORTING, label: '03 · Processing' },
          { id: STAGES.DONE, label: '04 · Report' },
        ].map((step) => (
          <div
            key={step.id}
            className={`px-4 py-3 font-mono text-xs uppercase tracking-wider border-r last:border-r-0 border-subtle ${
              stage === step.id ? 'bg-ink text-canvas font-bold' : 'text-ink-muted'
            }`}
          >
            {step.label}
          </div>
        ))}
      </div>

      {stage === STAGES.UPLOAD && (
        <div className="border border-subtle bg-canvas p-6 sm:p-10 space-y-6">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              addFiles(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="border border-dashed border-grid bg-surface p-10 text-center cursor-pointer hover:bg-muted-bg/50 transition-colors"
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => addFiles(e.target.files)}
            />
            <LuUpload className="w-8 h-8 text-vermilion mx-auto mb-3" aria-hidden="true" />
            <p className="font-display text-lg font-bold">Drop up to 50 artwork files</p>
            <p className="font-mono text-xs text-ink-muted mt-1">JPG · PNG · WEBP · Auto category detection</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <select
              value={globalCategory}
              onChange={(e) => setGlobalCategory(e.target.value)}
              aria-label="Global category override"
              className="min-h-[44px] px-3 bg-surface border border-subtle text-xs font-mono"
            >
              <option value="">Auto-detect category from filename</option>
              {categoryOptions.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Override Base Price (৳)"
              value={globalBasePrice}
              onChange={(e) => setGlobalBasePrice(e.target.value)}
              className="min-h-[44px] px-3 bg-surface border border-subtle text-sm font-mono"
            />
            <input
              type="number"
              placeholder="Override Original Price (৳)"
              value={globalOriginalPrice}
              onChange={(e) => setGlobalOriginalPrice(e.target.value)}
              className="min-h-[44px] px-3 bg-surface border border-subtle text-sm font-mono"
            />
          </div>

          {files.length > 0 && (
            <div className="flex items-center justify-between pt-4 border-t border-subtle">
              <span className="font-mono text-xs">{files.length} files queued</span>
              <Button variant="primary" onClick={handlePreview}>
                <span>Validate &amp; Preview</span>
                <LuArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>
      )}

      {stage === STAGES.PREVIEW && (
        <div className="space-y-4">
          <div className="border border-subtle bg-canvas overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface border-b border-grid font-mono text-[11px] uppercase">
                <tr>
                  <th className="px-4 py-3">File</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Base Price</th>
                  <th className="px-4 py-3 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle text-sm">
                {previews.map((p, i) => (
                  <tr key={i}>
                    <td className="px-4 py-2.5 font-mono text-xs text-ink-muted">{p.filename}</td>
                    <td className="px-4 py-2.5">
                      <input
                        value={p.title}
                        onChange={(e) => {
                          const next = [...previews];
                          next[i].title = e.target.value;
                          setPreviews(next);
                        }}
                        className="w-full px-2 py-1 border border-subtle bg-surface text-sm"
                      />
                    </td>
                    <td className="px-4 py-2.5">
                      <select
                        value={p.category}
                        onChange={(e) => {
                          const next = [...previews];
                          next[i].category = e.target.value;
                          setPreviews(next);
                        }}
                        className="px-2 py-1 border border-subtle bg-surface text-xs font-mono"
                      >
                        {categoryOptions.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2.5">
                      <input
                        type="number"
                        value={p.basePrice}
                        onChange={(e) => {
                          const next = [...previews];
                          next[i].basePrice = Number(e.target.value);
                          setPreviews(next);
                        }}
                        className="w-24 px-2 py-1 border border-subtle bg-surface text-xs font-mono"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setFiles((f) => f.filter((_, idx) => idx !== i));
                          setPreviews((pr) => pr.filter((_, idx) => idx !== i));
                        }}
                        className="text-status-danger p-1.5 cursor-pointer"
                      >
                        <LuTrash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between">
            <Button variant="secondary" onClick={resetAll}>Back</Button>
            <Button variant="primary" onClick={handleImport}>Import {previews.length} Products</Button>
          </div>
        </div>
      )}

      {stage === STAGES.IMPORTING && (
        <div className="border border-grid bg-surface p-10 text-center space-y-4">
          <p className="font-display text-xl font-bold">Uploading &amp; Processing Batch...</p>
          <div className="w-full max-w-md mx-auto h-2 bg-muted-bg">
            <div className="h-full bg-vermilion transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="font-mono text-xs tabular-nums">{progress}%</p>
        </div>
      )}

      {stage === STAGES.DONE && results && (
        <div className="border border-grid bg-surface p-8 space-y-4">
          <div className="flex items-center gap-3">
            <LuCheck className="w-6 h-6 text-status-success" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold">Batch Import Complete</h2>
          </div>
          <div className="flex gap-3">
            <Badge variant="success">{results.success?.length || 0} Succeeded</Badge>
            <Badge variant={results.failed?.length ? 'danger' : 'neutral'}>
              {results.failed?.length || 0} Failed
            </Badge>
          </div>
          <Button variant="primary" onClick={resetAll}>Import Another Batch</Button>
        </div>
      )}
    </div>
  );
}

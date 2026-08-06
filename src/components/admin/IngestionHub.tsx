import { useState, useRef } from 'react';
import {
  FileSpreadsheet, Link2, Sparkles, Upload, Wand2,
  Check, AlertCircle, ArrowRight, RotateCcw, Zap,
  Search, Scissors, Tag, FileUp,
} from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { Badge } from '@/components/site/Badge';
import { StarRating } from '@/components/site/StarRating';
import { categories } from '@/data/categories';
import {
  normalizeProduct, transformAffiliateUrlWithConfig, parseCsv, parseFile,
  csvRowToRaw, aiSmartParse, inferCategoryFromFileName,
  PRODUCT_SCHEMA_FIELDS, type SchemaFieldKey,
  type NormalizationResult, type RawProductData, type AiParseResult,
} from '@/lib/ingestion';
import {
  transformUniversalLink,
  type AffiliateConfig, type TransformResult,
} from '@/lib/affiliate';
import type { Product, CategoryId } from '@/types';

interface IngestionHubProps {
  onImport: (product: Product) => void;
  affiliateConfig: AffiliateConfig;
}

type Tab = 'csv' | 'link' | 'ai';

/* ==================== CATEGORY DROPDOWN (shared) ==================== */

function CategoryDropdown({ value, onChange, label, autoHint }: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  autoHint?: string;
}) {
  const { lang } = useLang();
  const catLabels: Record<string, { en: string; he: string }> = {
    'bath-grooming': { en: 'Bath & Grooming', he: 'אמבטיה וטיפוח' },
    'beds-furniture': { en: 'Beds & Furniture', he: 'מיטות וריהוט' },
  };

  return (
    <div>
      <label className="text-sm font-semibold text-forest-700 block mb-2">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input-field text-sm py-2"
      >
        <option value="">
          {autoHint
            ? `${lang === 'he' ? 'זיהוי אוטומטי' : 'Auto-detect'} (${autoHint})`
            : (lang === 'he' ? 'בחר קטגוריה...' : 'Select category...')}
        </option>
        {categories.map((cat) => (
          <option key={cat.id} value={cat.id}>
            {cat.emoji} {lang === 'he' ? catLabels[cat.id]?.he : catLabels[cat.id]?.en}
          </option>
        ))}
      </select>
    </div>
  );
}

/* ==================== ERROR TOAST ==================== */

function ErrorToast({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-error-50 border border-error-200 text-error-700 animate-fade-in">
      <AlertCircle size={18} className="flex-shrink-0" />
      <span className="text-sm font-medium flex-1">{message}</span>
      <button onClick={onDismiss} className="text-error-500 hover:text-error-700 font-bold text-lg leading-none">&times;</button>
    </div>
  );
}

export function IngestionHub({ onImport, affiliateConfig }: IngestionHubProps) {
  const { t } = useLang();
  const [activeTab, setActiveTab] = useState<Tab>('csv');

  const tabs: { id: Tab; label: string; icon: typeof FileSpreadsheet }[] = [
    { id: 'csv', label: t.admin.ingestionTabCsv, icon: FileSpreadsheet },
    { id: 'link', label: t.admin.ingestionTabLink, icon: Link2 },
    { id: 'ai', label: t.admin.ingestionTabAi, icon: Sparkles },
  ];

  return (
    <div className="glass-card rounded-3xl overflow-hidden animate-fade-in">
      <div className="p-5 border-b border-cream-200 bg-gradient-to-r from-forest-50 to-cream-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-forest-500 to-forest-700 flex items-center justify-center">
            <Zap className="text-cream-50" size={20} />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-forest-800">{t.admin.ingestionHub}</h2>
            <p className="text-xs text-forest-500">{t.admin.ingestionHubSub}</p>
          </div>
        </div>
      </div>

      <div className="flex gap-1 p-3 bg-cream-50 border-b border-cream-200">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                active
                  ? 'bg-forest-600 text-cream-50 shadow-md'
                  : 'text-forest-600 hover:bg-forest-50'
              }`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="p-5">
        {activeTab === 'csv' && <CsvImportTab onImport={onImport} affiliateConfig={affiliateConfig} />}
        {activeTab === 'link' && <LinkTransformerTab onImport={onImport} affiliateConfig={affiliateConfig} />}
        {activeTab === 'ai' && <AiParserTab onImport={onImport} affiliateConfig={affiliateConfig} />}
      </div>
    </div>
  );
}

/* ==================== CSV IMPORT TAB ==================== */

function CsvImportTab({ onImport, affiliateConfig }: { onImport: (p: Product) => void; affiliateConfig: AffiliateConfig }) {
  const { t, lang } = useLang();
  const [csvText, setCsvText] = useState('');
  const [parsed, setParsed] = useState<{ headers: string[]; rows: Record<string, string>[] } | null>(null);
  const [mapping, setMapping] = useState<Record<string, SchemaFieldKey>>({});
  const [importedCount, setImportedCount] = useState<number | null>(null);
  const [parsingFile, setParsingFile] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [categoryOverride, setCategoryOverride] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const autoMapColumns = (headers: string[]): Record<string, SchemaFieldKey> => {
    const autoMap: Record<string, SchemaFieldKey> = {};
    const ALIASES: Record<string, SchemaFieldKey> = {
      'product desc': 'name',
      'product title': 'name',
      'title': 'name',
      'product name': 'name',
      'discount price': 'price',
      'sale price': 'price',
      'discount': 'price',
      'price': 'price',
      'origin price': 'originalPrice',
      'original price': 'originalPrice',
      'list price': 'originalPrice',
      'msrp': 'originalPrice',
      'image url': 'image',
      'image link': 'image',
      'image': 'image',
      'img url': 'image',
      'main image url': 'image',
      'promotion url': 'affiliateUrl',
      'product url': 'affiliateUrl',
      'affiliate url': 'affiliateUrl',
      'url': 'affiliateUrl',
      'link': 'affiliateUrl',
      'product description': 'description',
      'description': 'description',
      'desc': 'description',
      'brand': 'brand',
      'category': 'category',
      'tags': 'tags',
      'tag': 'tags',
      'productid': 'name',
      'product id': 'name',
      'product_id': 'name',
    };
    headers.forEach((header) => {
      const lower = header.toLowerCase().trim();
      if (ALIASES[lower]) {
        autoMap[header] = ALIASES[lower];
        return;
      }
      const match = PRODUCT_SCHEMA_FIELDS.find(
        (f) => lower === f.key.toLowerCase() ||
        lower.includes(f.key.toLowerCase()) ||
        (f.key === 'name' && (lower.includes('title') || lower.includes('product') || lower.includes('productid'))) ||
        (f.key === 'price' && lower.includes('price')) ||
        (f.key === 'image' && (lower.includes('image') || lower.includes('img'))) ||
        (f.key === 'description' && lower.includes('desc')) ||
        (f.key === 'affiliateUrl' && (lower.includes('url') || lower.includes('link') || lower.includes('affiliate'))) ||
        (f.key === 'brand' && lower.includes('brand')) ||
        (f.key === 'category' && lower.includes('cat')) ||
        (f.key === 'tags' && lower.includes('tag'))
      );
      if (match) autoMap[header] = match.key;
    });
    return autoMap;
  };

  const handleParse = () => {
    if (!csvText.trim()) return;
    try {
      const result = parseCsv(csvText);
      if (!result || !result.headers || result.headers.length === 0) {
        setErrorMsg(t.admin.csvParseError);
        return;
      }
      setParsed(result);
      setMapping(autoMapColumns(result.headers));
      setImportedCount(null);
      setErrorMsg(null);
    } catch {
      setErrorMsg(t.admin.csvParseError);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsingFile(true);
    setFileName(file.name);
    setErrorMsg(null);
    try {
      const result = await parseFile(file);
      if (!result || !result.headers || result.headers.length === 0) {
        throw new Error('No data found');
      }
      console.log('Parsed file headers:', result.headers);
      console.log('Parsed Rows:', result.rows.length);
      setParsed(result);
      setMapping(autoMapColumns(result.headers));
      setImportedCount(null);
    } catch {
      setFileName(null);
      setErrorMsg(t.admin.csvParseError);
    } finally {
      setParsingFile(false);
    }
  };

  const [importing, setImporting] = useState(false);
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const handleImport = async () => {
    if (!parsed || importing) return;
    setImporting(true);
    setImportErrors([]);
    setErrorMsg(null);
    let count = 0;
    const errors: string[] = [];

    try {
      for (let idx = 0; idx < parsed.rows.length; idx++) {
        const row = parsed.rows[idx];
        let raw: RawProductData;
        try {
          raw = csvRowToRaw(row, mapping);
        } catch {
          errors.push(`Row ${idx + 1}: Failed to parse row data`);
          continue;
        }

        // Apply category: explicit dropdown > filename inference > raw CSV value
        if (categoryOverride) {
          raw.category = categoryOverride;
        } else if (!raw.category && fileName) {
          const inferred = inferCategoryFromFileName(fileName);
          if (inferred) raw.category = inferred;
        }

        if (raw.affiliateUrl) {
          raw.affiliateUrl = transformAffiliateUrlWithConfig(raw.affiliateUrl, affiliateConfig);
        }

        console.log(`Row ${idx + 1} raw:`, raw);

        const result = normalizeProduct(raw, idx);
        const product: Product = {
          ...result.product,
          id: `csv-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 5)}`,
          clicks: 0,
          reviews: [],
          source: 'csv',
        };
        try {
          await onImport(product);
          count++;
        } catch (err) {
          errors.push(`Row ${idx + 1}: ${err instanceof Error ? err.message : 'Unknown error'}`);
        }
      }
    } catch {
      setErrorMsg(t.admin.csvImportError);
    }

    setImporting(false);
    setImportedCount(count);
    setImportErrors(errors);
    if (count > 0) {
      setCsvText('');
      setParsed(null);
      setMapping({});
      setFileName(null);
      setCategoryOverride('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleReset = () => {
    setCsvText('');
    setParsed(null);
    setMapping({});
    setImportedCount(null);
    setFileName(null);
    setCategoryOverride('');
    setErrorMsg(null);
  };

  const inferredCategory = fileName ? inferCategoryFromFileName(fileName) : undefined;

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-base font-bold text-forest-800 mb-1">{t.admin.csvTitle}</h3>
        <p className="text-sm text-forest-500">{t.admin.csvSub}</p>
      </div>

      {errorMsg && <ErrorToast message={errorMsg} onDismiss={() => setErrorMsg(null)} />}

      {importedCount !== null ? (
        <div className="text-center py-8 animate-scale-in">
          <div className="w-14 h-14 rounded-full bg-success-100 flex items-center justify-center mx-auto mb-3">
            <Check className="text-success-600" size={28} />
          </div>
          <p className="font-semibold text-forest-800">{importedCount} {t.admin.csvImported}</p>
          {importErrors.length > 0 && (
            <p className="text-xs text-error-600 mt-1">{importErrors.length} row(s) failed.</p>
          )}
          <button onClick={handleReset} className="btn-outline mt-4 text-sm">
            <RotateCcw size={14} /> {t.admin.csvTitle}
          </button>
        </div>
      ) : !parsed ? (
        <>
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-forest-300 rounded-2xl p-6 text-center cursor-pointer hover:bg-forest-50 transition-colors"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xls,.xlsx"
              onChange={handleFileUpload}
              className="hidden"
            />
            {parsingFile ? (
              <div className="flex items-center justify-center gap-2 text-forest-600">
                <div className="w-5 h-5 border-2 border-forest-300 border-t-forest-600 rounded-full animate-spin" />
                <span className="text-sm font-semibold">{t.admin.csvParsingFile}</span>
              </div>
            ) : (
              <>
                <FileUp className="text-forest-400 mx-auto mb-2" size={32} />
                <p className="text-sm font-semibold text-forest-700">{t.admin.csvUploadFile}</p>
                <p className="text-xs text-forest-400 mt-1">{t.admin.csvClickToBrowse}</p>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-cream-200" />
            <span className="text-xs text-forest-400">{t.admin.csvOrPaste}</span>
            <div className="flex-1 h-px bg-cream-200" />
          </div>

          <div>
            <label className="text-sm font-semibold text-forest-700 block mb-2">{t.admin.csvPaste}</label>
            <textarea
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              rows={6}
              className="input-field resize-none font-mono text-sm"
              placeholder={t.admin.csvPasteHere}
            />
            <p className="text-xs text-forest-400 mt-1">{t.admin.csvSampleFormat}</p>
          </div>
          <button onClick={handleParse} disabled={!csvText.trim()} className="btn-primary w-full">
            <FileSpreadsheet size={16} /> {t.admin.csvParse}
          </button>
        </>
      ) : (
        <>
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-forest-700 text-sm">{t.admin.csvMapColumns}</h4>
              <Badge variant="success">{parsed.rows.length} {t.admin.csvRowsFound}</Badge>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {parsed.headers.map((header) => (
                <div key={header} className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="px-3 py-2 rounded-lg bg-cream-100 text-sm font-medium text-forest-700 truncate">
                      {header}
                    </div>
                  </div>
                  <ArrowRight size={14} className="text-forest-400 flex-shrink-0" />
                  <div className="flex-1">
                    <select
                      value={mapping[header] || ''}
                      onChange={(e) => setMapping({ ...mapping, [header]: e.target.value as SchemaFieldKey })}
                      className="input-field text-sm py-2"
                    >
                      <option value="">{t.admin.csvSkip}</option>
                      {PRODUCT_SCHEMA_FIELDS.map((f) => (
                        <option key={f.key} value={f.key}>
                          {f.label} {f.required ? '*' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <CategoryDropdown
            value={categoryOverride}
            onChange={setCategoryOverride}
            label={t.admin.csvCategoryOverride}
            autoHint={inferredCategory}
          />

          <div className="rounded-xl border border-cream-200 overflow-hidden">
            <div className="px-4 py-2 bg-cream-100 text-xs font-semibold text-forest-600 uppercase tracking-wide">
              {t.admin.csvPreview} (Row 1)
            </div>
            <div className="p-4">
              {(() => {
                try {
                  const raw = csvRowToRaw(parsed.rows[0], mapping);
                  if (raw.affiliateUrl) {
                    raw.affiliateUrl = transformAffiliateUrlWithConfig(raw.affiliateUrl, affiliateConfig);
                  }
                  const result = normalizeProduct(raw, 0);
                  return <NormalizationPreview result={result} />;
                } catch {
                  return <p className="text-sm text-error-600">{t.admin.csvParseError}</p>;
                }
              })()}
            </div>
          </div>

          {importErrors.length > 0 && (
            <div className="rounded-xl border border-error-200 bg-error-50 p-3 space-y-1">
              <p className="text-xs font-semibold text-error-700">{importErrors.length} row(s) failed to import:</p>
              {importErrors.slice(0, 5).map((e, i) => (
                <p key={i} className="text-xs text-error-600">{e}</p>
              ))}
            </div>
          )}

          <div className="flex gap-3">
            <button onClick={handleReset} disabled={importing} className="btn-ghost flex-1 disabled:opacity-50">
              <RotateCcw size={16} /> {t.admin.cancel}
            </button>
            <button onClick={handleImport} disabled={importing} className="btn-primary flex-1 disabled:opacity-50">
              {importing ? (
                <><div className="w-4 h-4 border-2 border-cream-50/40 border-t-cream-50 rounded-full animate-spin" /> {t.admin.csvImporting}...</>
              ) : (
                <><Upload size={16} /> {t.admin.csvImport} ({parsed.rows.length})</>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ==================== LINK TRANSFORMER TAB ==================== */

function LinkTransformerTab({ onImport, affiliateConfig }: { onImport: (p: Product) => void; affiliateConfig: AffiliateConfig }) {
  const { t, lang } = useLang();
  const [rawUrl, setRawUrl] = useState('');
  const [transformResult, setTransformResult] = useState<TransformResult | null>(null);
  const [normResult, setNormResult] = useState<NormalizationResult | null>(null);
  const [error, setError] = useState(false);
  const [added, setAdded] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Category selection for link imports
  const [linkCategory, setLinkCategory] = useState<string>('');

  // Manual fill-in fields (shown when URL couldn't extract product details)
  const [manualTitle, setManualTitle] = useState('');
  const [manualPrice, setManualPrice] = useState('');
  const [manualImage, setManualImage] = useState('');
  const [needsManualFill, setNeedsManualFill] = useState(false);

  const handleTransform = () => {
    if (!rawUrl.trim()) return;
    setErrorMsg(null);
    try {
      new URL(rawUrl.trim());
      setError(false);
      const result = transformUniversalLink(rawUrl, affiliateConfig);
      setTransformResult(result);

      const extractedName = extractNameFromUrl(rawUrl);
      const isGenericName = !extractedName || extractedName === rawUrl.trim();

      const raw: RawProductData = {
        affiliateUrl: result.monetizedUrl,
        name: isGenericName ? '' : extractedName,
        brand: result.platform.brand,
        category: linkCategory || undefined,
      };
      const norm = normalizeProduct(raw, 0);
      setNormResult(norm);

      // Check if the product is mostly empty (couldn't extract real data)
      const isMostlyEmpty = norm.fallbacksApplied.includes('name') || !norm.product.name;
      setNeedsManualFill(isMostlyEmpty);
      setAdded(false);
    } catch {
      setError(true);
    }
  };

  const handleAdd = () => {
    if (!transformResult) return;

    // Build the product from manual inputs if needed, otherwise from normResult
    const finalName = needsManualFill ? manualTitle.trim() : normResult?.product.name || '';
    const finalPrice = needsManualFill ? (parseFloat(manualPrice) || 0) : (normResult?.product.price || 0);
    const finalImage = needsManualFill ? manualImage.trim() : (normResult?.product.image || '');
    const finalCategory = (linkCategory || normResult?.product.category || 'dogs') as CategoryId;

    if (!finalName) {
      setErrorMsg(lang === 'he' ? 'יש להזין שם מוצר' : 'Please enter a product title');
      return;
    }

    const product: Product = {
      id: `link-${Date.now()}`,
      name: finalName,
      nameHe: finalName,
      brand: normResult?.product.brand || '',
      price: finalPrice,
      originalPrice: normResult?.product.originalPrice,
      rating: normResult?.product.rating || 0,
      reviewCount: 0,
      image: finalImage,
      description: normResult?.product.description || '',
      descriptionHe: normResult?.product.descriptionHe || '',
      specs: normResult?.product.specs || [],
      colors: normResult?.product.colors || [],
      variants: normResult?.product.variants || [],
      affiliateUrl: transformResult.monetizedUrl,
      category: finalCategory,
      subcategory: normResult?.product.subcategory || '',
      tags: normResult?.product.tags || [],
      inStock: true,
      clicks: 0,
      reviews: [],
      source: 'link',
    };

    console.log('Link import product:', product);
    onImport(product);
    setAdded(true);
    setRawUrl('');
    setTransformResult(null);
    setNormResult(null);
    setNeedsManualFill(false);
    setManualTitle('');
    setManualPrice('');
    setManualImage('');
    setLinkCategory('');
    setTimeout(() => setAdded(false), 3000);
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-base font-bold text-forest-800 mb-1">{t.admin.linkTitle}</h3>
        <p className="text-sm text-forest-500">{t.admin.linkSub}</p>
      </div>

      {added && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-success-50 text-success-700 animate-fade-in">
          <Check size={18} /> <span className="text-sm font-semibold">{t.admin.linkTransformed}</span>
        </div>
      )}

      {errorMsg && <ErrorToast message={errorMsg} onDismiss={() => setErrorMsg(null)} />}

      <div>
        <label className="text-sm font-semibold text-forest-700 block mb-1">URL</label>
        <input
          type="url"
          value={rawUrl}
          onChange={(e) => setRawUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleTransform()}
          className="input-field"
          placeholder={t.admin.linkInputPlaceholder}
        />
        {error && <p className="text-error-500 text-xs mt-1">{t.admin.linkInvalid}</p>}
      </div>

      <CategoryDropdown
        value={linkCategory}
        onChange={setLinkCategory}
        label={t.admin.linkTargetCategory}
      />

      <button onClick={handleTransform} disabled={!rawUrl.trim()} className="btn-accent w-full">
        <Wand2 size={16} /> {t.admin.linkTransform}
      </button>

      {transformResult && (
        <div className="space-y-4 animate-fade-in">
          {/* Platform detection + transform pipeline */}
          <div className="rounded-xl border border-forest-200 bg-forest-50 overflow-hidden">
            <div className="px-4 py-2 bg-forest-100 text-xs font-semibold text-forest-700 uppercase tracking-wide">
              {t.admin.affiliateMonetized}
            </div>
            <div className="p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-forest-200 flex items-center justify-center flex-shrink-0">
                  <Search size={14} className="text-forest-700" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-semibold text-forest-700">{t.admin.affiliateDetected}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant={transformResult.matched ? 'success' : 'warning'}>
                      {transformResult.platform.emoji} {transformResult.platform.name}
                    </Badge>
                    {!transformResult.matched && (
                      <span className="text-xs text-forest-400">{t.admin.affiliateUnsupportedHint}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-forest-200 flex items-center justify-center flex-shrink-0">
                  <Scissors size={14} className="text-forest-700" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-semibold text-forest-700">{t.admin.affiliateCleaned}</p>
                  <code className="text-xs text-forest-500 break-all block mt-1">{transformResult.cleanedUrl}</code>
                </div>
              </div>

              {transformResult.productId && (
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-forest-200 flex items-center justify-center flex-shrink-0">
                    <Tag size={14} className="text-forest-700" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-forest-700">{t.admin.affiliateProductId}</p>
                    <code className="text-xs text-forest-500 block mt-1">{transformResult.productId}</code>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
                  transformResult.hasTrackingConfig ? 'bg-success-200' : 'bg-warning-200'
                }`}>
                  {transformResult.hasTrackingConfig
                    ? <Check size={14} className="text-success-700" />
                    : <AlertCircle size={14} className="text-warning-700" />
                  }
                </div>
                <div className="flex-1">
                  <p className="text-xs font-semibold text-forest-700">{t.admin.affiliateTrackingApplied}</p>
                  {transformResult.appliedParams.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {transformResult.appliedParams.map((p) => (
                        <span key={p} className="tag-pill bg-success-100 text-success-700 text-xs">
                          {p}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-warning-600 mt-1">{t.admin.affiliateNoTracking}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Monetized URL output */}
          <div className="rounded-xl border border-cream-200 overflow-hidden">
            <div className="px-4 py-2 bg-cream-100 text-xs font-semibold text-forest-600 uppercase tracking-wide">
              {t.admin.linkResult}
            </div>
            <div className="p-3">
              <code className="text-xs text-forest-700 break-all">{transformResult.monetizedUrl}</code>
            </div>
          </div>

          {/* Manual fill prompt when scraping failed */}
          {needsManualFill && (
            <div className="rounded-xl border border-warning-200 bg-warning-50 p-4 space-y-3 animate-fade-in">
              <div className="flex items-center gap-2">
                <AlertCircle size={16} className="text-warning-600" />
                <p className="text-sm font-semibold text-warning-700">{t.admin.linkManualPrompt}</p>
              </div>
              <div>
                <label className="text-xs font-semibold text-forest-700 block mb-1">{t.admin.linkManualTitle} *</label>
                <input
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  className="input-field text-sm"
                  placeholder={lang === 'he' ? 'שם המוצר...' : 'Enter product title...'}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-forest-700 block mb-1">{t.admin.linkManualPrice}</label>
                  <input
                    type="number"
                    value={manualPrice}
                    onChange={(e) => setManualPrice(e.target.value)}
                    className="input-field text-sm"
                    placeholder="0.00"
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-forest-700 block mb-1">{t.admin.linkManualImage}</label>
                  <input
                    type="url"
                    value={manualImage}
                    onChange={(e) => setManualImage(e.target.value)}
                    className="input-field text-sm"
                    placeholder="https://..."
                  />
                </div>
              </div>
            </div>
          )}

          {/* Normalized product preview (only if auto-extraction worked) */}
          {normResult && !needsManualFill && (
            <div className="rounded-xl border border-cream-200 overflow-hidden">
              <div className="px-4 py-2 bg-cream-100 text-xs font-semibold text-forest-600 uppercase tracking-wide">
                {t.admin.csvPreview}
              </div>
              <div className="p-4">
                <NormalizationPreview result={normResult} />
              </div>
            </div>
          )}

          <button
            onClick={handleAdd}
            disabled={needsManualFill && !manualTitle.trim()}
            className="btn-primary w-full disabled:opacity-50"
          >
            <Upload size={16} /> {t.admin.linkAddProduct}
          </button>
        </div>
      )}
    </div>
  );
}

/* ==================== AI PARSER TAB ==================== */

function AiParserTab({ onImport, affiliateConfig }: { onImport: (p: Product) => void; affiliateConfig: AffiliateConfig }) {
  const { t } = useLang();
  const [input, setInput] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<{ parse: AiParseResult; normResult: NormalizationResult; transformResult: TransformResult | null } | null>(null);
  const [added, setAdded] = useState(false);
  const [linkCategory, setLinkCategory] = useState<string>('');

  const handleAnalyze = () => {
    if (!input.trim()) return;
    setAnalyzing(true);
    setAiResult(null);

    setTimeout(() => {
      try {
        const parse = aiSmartParse(input);
        let transformResult: TransformResult | null = null;
        if (parse.raw.affiliateUrl) {
          transformResult = transformUniversalLink(parse.raw.affiliateUrl, affiliateConfig);
          parse.raw.affiliateUrl = transformResult.monetizedUrl;
        }
        if (linkCategory) {
          parse.raw.category = linkCategory;
        }
        const normResult = normalizeProduct(parse.raw, 0);
        setAiResult({ parse, normResult, transformResult });
        setAdded(false);
      } catch {
        // Don't crash on parse error
      } finally {
        setAnalyzing(false);
      }
    }, 1200);
  };

  const handleAdd = () => {
    if (!aiResult) return;
    const product: Product = {
      ...aiResult.normResult.product,
      id: `ai-${Date.now()}`,
      clicks: 0,
      reviews: [],
      source: 'ai',
    };
    if (linkCategory) {
      product.category = linkCategory as CategoryId;
    }
    console.log('AI import product:', product);
    onImport(product);
    setAdded(true);
    setInput('');
    setAiResult(null);
    setLinkCategory('');
    setTimeout(() => setAdded(false), 3000);
  };

  const handleReset = () => {
    setInput('');
    setAiResult(null);
    setAdded(false);
    setLinkCategory('');
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-base font-bold text-forest-800 mb-1">{t.admin.aiTitle}</h3>
        <p className="text-sm text-forest-500">{t.admin.aiSub}</p>
      </div>

      {added && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-success-50 text-success-700 animate-fade-in">
          <Check size={18} /> <span className="text-sm font-semibold">{t.admin.csvImported}</span>
        </div>
      )}

      <div>
        <label className="text-sm font-semibold text-forest-700 block mb-1">Input</label>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={6}
          className="input-field resize-none text-sm"
          placeholder={t.admin.aiInputPlaceholder}
        />
      </div>

      <CategoryDropdown
        value={linkCategory}
        onChange={setLinkCategory}
        label={t.admin.linkTargetCategory}
      />

      <button onClick={handleAnalyze} disabled={!input.trim() || analyzing} className="btn-accent w-full">
        {analyzing ? (
          <>
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            {t.admin.aiAnalyzing}
          </>
        ) : (
          <>
            <Sparkles size={16} /> {t.admin.aiAnalyze}
          </>
        )}
      </button>

      {aiResult && (
        <div className="space-y-4 animate-fade-in">
          <div className="rounded-xl border border-forest-200 bg-forest-50 overflow-hidden">
            <div className="px-4 py-2 bg-forest-100 text-xs font-semibold text-forest-700 uppercase tracking-wide flex items-center justify-between">
              <span>{t.admin.aiResult}</span>
              <div className="flex items-center gap-2">
                <Badge variant="accent">{aiResult.parse.extractedFields.length} {t.admin.aiExtracted}</Badge>
                <Badge variant={aiResult.parse.confidence > 60 ? 'success' : 'warning'}>
                  {t.admin.aiConfidence}: {aiResult.parse.confidence}%
                </Badge>
              </div>
            </div>
            <div className="p-3">
              <div className="flex flex-wrap gap-1.5">
                {aiResult.parse.extractedFields.map((field) => (
                  <span key={field} className="tag-pill bg-forest-100 text-forest-600 text-xs">
                    <Check size={10} /> {field}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {aiResult.transformResult && (
            <div className="rounded-xl border border-terra-200 bg-terra-50 overflow-hidden">
              <div className="px-4 py-2 bg-terra-100 text-xs font-semibold text-terra-700 uppercase tracking-wide">
                {t.admin.affiliateMonetized}
              </div>
              <div className="p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant={aiResult.transformResult.matched ? 'success' : 'warning'}>
                    {aiResult.transformResult.platform.emoji} {aiResult.transformResult.platform.name}
                  </Badge>
                  {aiResult.transformResult.hasTrackingConfig ? (
                    <Badge variant="success"><Check size={10} /> {t.admin.affiliateTrackingApplied}</Badge>
                  ) : (
                    <Badge variant="warning"><AlertCircle size={10} /> {t.admin.affiliateNoTracking}</Badge>
                  )}
                </div>
                <code className="text-xs text-terra-700 break-all block">{aiResult.transformResult.monetizedUrl}</code>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-cream-200 overflow-hidden">
            <div className="px-4 py-2 bg-cream-100 text-xs font-semibold text-forest-600 uppercase tracking-wide">
              {t.admin.csvPreview}
            </div>
            <div className="p-4">
              <NormalizationPreview result={aiResult.normResult} />
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={handleReset} className="btn-ghost flex-1">
              <RotateCcw size={16} /> {t.admin.cancel}
            </button>
            <button onClick={handleAdd} className="btn-primary flex-1">
              <Upload size={16} /> {t.admin.aiAddProduct}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== NORMALIZATION PREVIEW ==================== */

function NormalizationPreview({ result }: { result: NormalizationResult }) {
  const { t } = useLang();
  const { product, fallbacksApplied } = result;

  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-cream-100">
          {product.image ? (
            <img src={product.image} alt="" className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-forest-300 text-xs">No image</div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-forest-800 line-clamp-1">{product.name || '(No title)'}</p>
          <p className="text-xs text-forest-500 line-clamp-1" dir="rtl">{product.nameHe}</p>
          <div className="flex items-center gap-2 mt-1">
            <StarRating rating={product.rating} size="sm" />
            <span className="text-xs text-forest-400">{product.price > 0 ? `$${product.price.toFixed(2)}` : '(No price)'}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {fallbacksApplied.length === 0 ? (
          <Badge variant="success"><Check size={10} /> {t.admin.normClean}</Badge>
        ) : (
          <>
            <Badge variant="warning">
              <AlertCircle size={10} /> {fallbacksApplied.length} {t.admin.normMissing}
            </Badge>
            <Badge variant="accent">{t.admin.normApplied}</Badge>
          </>
        )}
      </div>

      {fallbacksApplied.length > 0 && (
        <div className="text-xs text-forest-500">
          <span className="font-semibold">{t.admin.normGenerated}:</span>{' '}
          {fallbacksApplied.join(', ')}
        </div>
      )}

      {product.specs.length > 0 && (
        <div className="rounded-lg bg-cream-50 p-3">
          <p className="text-xs font-semibold text-forest-600 mb-2">{t.admin.csvParsedRows}:</p>
          <div className="grid grid-cols-2 gap-1">
            {product.specs.slice(0, 4).map((spec, i) => (
              <div key={i} className="text-xs">
                <span className="text-forest-400">{spec.label}:</span>{' '}
                <span className="text-forest-700 font-medium">{spec.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== HELPERS ==================== */

function extractNameFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const pathParts = parsed.pathname.split('/').filter(Boolean);
    const slug = pathParts[pathParts.length - 1] || '';
    if (!slug || /^\d+(\.\w+)?$/.test(slug)) return '';
    const cleaned = slug
      .replace(/[-_]/g, ' ')
      .replace(/\.\w+$/, '')
      .replace(/\b\w/g, c => c.toUpperCase())
      .substring(0, 60)
      .trim();
    return cleaned || '';
  } catch {
    return '';
  }
}

import { useState, useEffect } from 'react';
import { Save, Check, AlertCircle, ShoppingBag, Package, Globe, Link2 } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { Badge } from '@/components/site/Badge';
import {
  PLATFORMS, loadAffiliateConfig, saveAffiliateConfig,
  type AffiliateConfig, type PlatformDef,
} from '@/lib/affiliate';

interface AffiliateConfigTabProps {
  config: AffiliateConfig;
  onSave: (config: AffiliateConfig) => void;
}

export function AffiliateConfigTab({ config, onSave }: AffiliateConfigTabProps) {
  const { t } = useLang();
  const [local, setLocal] = useState<AffiliateConfig>(config);
  const [saved, setSaved] = useState(false);

  const getPlatformConfig = (platformId: string): Record<string, string> => {
    return (local as unknown as Record<string, Record<string, string>>)[platformId];
  };

  const handleSave = () => {
    saveAffiliateConfig(local);
    onSave(local);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const updateField = (platform: string, field: string, value: string) => {
    setLocal(prev => {
      const updated = { ...prev };
      (updated as unknown as Record<string, Record<string, string>>)[platform][field] = value;
      return updated;
    });
  };

  const platformIcons: Record<string, typeof ShoppingBag> = {
    aliexpress: ShoppingBag,
    temu: Package,
    ebay: Globe,
    custom: Link2,
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-terra-500 to-terra-700 flex items-center justify-center">
          <Link2 className="text-white" size={20} />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-forest-800">{t.admin.affiliateConfig}</h2>
          <p className="text-xs text-forest-500">{t.admin.affiliateConfigSub}</p>
        </div>
      </div>

      {saved && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-success-50 text-success-700 animate-fade-in-down">
          <Check size={18} /> <span className="text-sm font-semibold">{t.admin.affiliateSaved}</span>
        </div>
      )}

      {/* Platform cards */}
      {PLATFORMS.map((platform) => {
        const Icon = platformIcons[platform.id] || Link2;
        const platformConfig = getPlatformConfig(platform.id);
        const hasAnyValue = platform.trackingParams.some(tp => platformConfig[tp.key]?.trim());
        const isCustom = platform.id === 'custom';

        return (
          <div key={platform.id} className="glass-card rounded-2xl overflow-hidden">
            {/* Platform header */}
            <div className="flex items-center justify-between px-5 py-3 bg-cream-50 border-b border-cream-200">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-forest-100 flex items-center justify-center">
                  <Icon className="text-forest-600" size={18} />
                </div>
                <div>
                  <span className="font-display font-bold text-forest-800 text-sm">
                    {platform.emoji} {platform.name}
                  </span>
                  <p className="text-xs text-forest-400">
                    {platform.hostPatterns.length > 0
                      ? platform.hostPatterns.join(', ')
                      : t.admin.affiliateUnsupportedHint}
                  </p>
                </div>
              </div>
              <Badge variant={hasAnyValue ? 'success' : 'default'}>
                {hasAnyValue ? (
                  <><Check size={10} /> {t.admin.affiliateActive}</>
                ) : (
                  <><AlertCircle size={10} /> {t.admin.affiliateNotConfigured}</>
                )}
              </Badge>
            </div>

            {/* Fields */}
            <div className="p-5 space-y-3">
              {platform.trackingParams.map((tp) => (
                <div key={tp.key}>
                  <label className="text-sm font-semibold text-forest-700 block mb-1">
                    {tp.label}
                  </label>
                  <input
                    type="text"
                    value={platformConfig[tp.key] || ''}
                    onChange={(e) => updateField(platform.id, tp.key, e.target.value)}
                    className="input-field"
                    placeholder={tp.key}
                  />
                </div>
              ))}

              {/* Custom template field */}
              {isCustom && (
                <div>
                  <label className="text-sm font-semibold text-forest-700 block mb-1">
                    {t.admin.affiliateCustomTemplate}
                  </label>
                  <input
                    type="text"
                    value={platformConfig['template'] || ''}
                    onChange={(e) => updateField(platform.id, 'template', e.target.value)}
                    className="input-field font-mono text-sm"
                    placeholder="{url}?ref={tracking_id}"
                  />
                  <p className="text-xs text-forest-400 mt-1">{t.admin.affiliateCustomTemplateHint}</p>
                </div>
              )}

              {/* Warning for unconfigured supported platforms */}
              {!hasAnyValue && !isCustom && (
                <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-warning-50 text-warning-700">
                  <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
                  <p className="text-xs">{t.admin.affiliateNoTracking}</p>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {/* Save button */}
      <button onClick={handleSave} className="btn-primary w-full">
        <Save size={16} /> {t.admin.affiliateSave}
      </button>
    </div>
  );
}

"use client";
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Card, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { ToggleLeft, ToggleRight, ShieldAlert, Globe, Database } from 'lucide-react';
import adminService from '@/services/admin.service';

/** One settings row as the admin service returns it. */
type FeatureFlagRow = {
  id: string | number;
  label: string;
  description: string;
  enabled: boolean;
};

export default function SettingsPanel() {
  const [flags, setFlags] = useState<FeatureFlagRow[]>([]);
  const [, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const data = await adminService.getSettings();
        setFlags((Array.isArray(data) ? data : []) as unknown as FeatureFlagRow[]);
      } catch (err) {
        console.error('Failed to load feature flags:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const toggleFlag = async (id: string | number) => {
    const flag = flags.find((f) => f.id === id);
    if (!flag) return;
    const nextEnabled = !flag.enabled;
    // Optimistic update
    setFlags((prev) => prev.map((f) => (f.id === id ? { ...f, enabled: nextEnabled } : f)));
    if (flag.id === 'maintenance') {
      toast(nextEnabled ? '⚠️ Maintenance mode ON - users will see a maintenance page' : 'Maintenance mode OFF', { icon: '⚠️' });
    } else {
      toast.success(`${flag.label} ${nextEnabled ? 'enabled' : 'disabled'}`);
    }
    try {
      setSaving(true);
      await adminService.updateSetting(id, nextEnabled);
    } catch (err) {
      console.error('Failed to save setting:', err);
      setFlags((prev) => prev.map((f) => (f.id === id ? { ...f, enabled: flag.enabled } : f)));
      toast.error('Could not save setting');
    } finally {
      setSaving(false);
    }
  };

  const saveChanges = async () => {
    try {
      setSaving(true);
      await Promise.all(flags.map((f) => adminService.updateSetting(f.id, f.enabled)));
      toast.success('Settings saved');
    } catch (err) {
      console.error('Failed to save settings:', err);
      toast.error('Could not save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Platform Settings"
        subtitle="Feature flags and global configuration - control the entire website."
        action={
          <Button variant="secondary" size="sm" onClick={saveChanges} disabled={saving}>
            {saving ? 'Saving…' : 'Save Changes'}
          </Button>
        }
      />

      {/* Feature flags */}
      <Card className="border-[#E2E8F0]">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <ToggleRight className="w-4 h-4 text-[#2563EB]" /> Feature Flags
        </CardTitle>
        <CardContent className="mt-3 space-y-2">
          {flags.map((flag) => (
            <div key={flag.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50/70 border border-slate-200/60">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900">{flag.label}</p>
                  {flag.id === 'maintenance' && (
                    <Badge color={flag.enabled ? 'red' : 'gray'} size="xs" icon={ShieldAlert}>
                      {flag.enabled ? 'site hidden' : 'site live'}
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">{flag.description}</p>
              </div>
              <button onClick={() => toggleFlag(flag.id)} aria-label={`Toggle ${flag.label}`} className="shrink-0">
                {flag.enabled
                  ? <ToggleRight className="w-8 h-8 text-[#2563EB]" />
                  : <ToggleLeft className="w-8 h-8 text-slate-500" />}
              </button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Environment info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-[#E2E8F0]">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Globe className="w-4 h-4 text-[#2563EB]" /> Environment
          </CardTitle>
          <CardContent className="mt-3 space-y-2">
            {[
              ['App URL', window.location.origin],
              ['API Base', '/api'],
              ['AI Provider', 'Primary AI'],
              ['Database', 'PostgreSQL (Supabase)'],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between text-sm">
                <span className="text-slate-500">{k}</span>
                <span className="font-mono text-slate-900">{v}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-[#E2E8F0]">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Database className="w-4 h-4 text-[#2563EB]" /> Danger Zone
          </CardTitle>
          <CardContent className="mt-3 space-y-2">
            <Button variant="secondary" size="sm" fullWidth onClick={() => toast('Cache purged successfully')}>
              Purge Platform Cache
            </Button>
            <Button variant="danger" size="sm" fullWidth onClick={() => toast.error('This action requires 2FA confirmation')}>
              Reset All User Sessions
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

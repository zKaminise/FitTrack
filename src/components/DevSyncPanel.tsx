import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './ui';
import { useSync } from '@/data/SupabaseSyncProvider';
import { isDemoMode } from '@/config/env';

/**
 * DEV-only sync status panel (§49). Shows connection, Supabase status, last sync
 * and pending count. Hidden in production builds.
 */
export function DevSyncPanel() {
  const { colors, spacing, radius } = useTheme();
  const sync = useSync();
  const [open, setOpen] = useState(false);
  if (!__DEV__) return null;

  const dot = sync.status === 'synced' ? colors.success : sync.status === 'error' ? colors.danger : sync.status === 'offline' ? colors.warning : colors.textMuted;
  const label = isDemoMode() ? 'DEMO' : sync.connected ? 'SUPABASE' : 'LOCAL';

  return (
    <View style={{ position: 'absolute', bottom: 74, right: 10, zIndex: 999 }} pointerEvents="box-none">
      <Pressable
        onPress={() => setOpen((v) => !v)}
        onLongPress={() => sync.syncNow()}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, paddingVertical: 6, paddingHorizontal: 10 }}
      >
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} />
        <Text variant="caption" color={colors.textMuted}>{label} · {sync.status}</Text>
      </Pressable>
      {open ? (
        <View style={{ marginTop: 6, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, minWidth: 180, gap: 2 }}>
          <Text variant="caption">Mode: {isDemoMode() ? 'demo (local)' : 'real'}</Text>
          <Text variant="caption">Supabase: {sync.connected ? 'connected' : 'not configured'}</Text>
          <Text variant="caption">Status: {sync.status}</Text>
          <Text variant="caption">Pending: {sync.pending ? 'yes' : '0'}</Text>
          <Text variant="caption">Last sync: {sync.lastSync ? new Date(sync.lastSync).toLocaleTimeString('pt-BR') : '—'}</Text>
          {sync.lastError ? <Text variant="caption" color={colors.danger}>Err: {sync.lastError.slice(0, 60)}</Text> : null}
          <Pressable onPress={() => sync.syncNow()} style={{ marginTop: 4 }}>
            <Text variant="caption" color={colors.accent}>↻ Sync now</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

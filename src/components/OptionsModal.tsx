import {
  Camera,
  Check,
  Gamepad2,
  Globe,
  Monitor,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { t } from '../game/i18n';
import { DEFAULT_SETTINGS } from '../game/storage';
import type {
  CameraZoomPreset,
  GameSettings,
  GraphicsQuality,
  LanguageCode,
} from '../game/types';

interface OptionsModalProps {
  settings: GameSettings;
  muted: boolean;
  inMatch?: boolean;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onToggleMute: () => void;
  onResetProgress?: () => void;
  onClose: () => void;
}

function ToggleRow({
  label,
  hint,
  checked,
  onToggle,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="w-full flex items-center justify-between gap-3 bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 rounded-xl px-3.5 py-2.5 text-left transition cursor-pointer"
    >
      <div>
        <div className="text-xs font-bold text-slate-100">{label}</div>
        <div className="text-[11px] text-slate-400">{hint}</div>
      </div>
      <div
        className={`w-11 h-6 rounded-md p-0.5 border transition flex items-center shrink-0 ${
          checked
            ? 'bg-amber-500 border-amber-300 justify-end'
            : 'bg-slate-950 border-slate-700 justify-start'
        }`}
      >
        <span
          className={`w-4 h-4 rounded-sm ${
            checked ? 'bg-slate-950' : 'bg-slate-500'
          }`}
        />
      </div>
    </button>
  );
}

export function OptionsModal({
  settings,
  muted,
  inMatch = false,
  onUpdateSettings,
  onToggleMute,
  onResetProgress,
  onClose,
}: OptionsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const lang: LanguageCode = settings.language === 'en' ? 'en' : 'ro';

  const qualityOptions: Array<{ id: GraphicsQuality; label: string; desc: string }> = [
    { id: 'low', label: t(lang, 'qualityLow'), desc: t(lang, 'qualityLowDesc') },
    { id: 'medium', label: t(lang, 'qualityMed'), desc: t(lang, 'qualityMedDesc') },
    { id: 'high', label: t(lang, 'qualityHigh'), desc: t(lang, 'qualityHighDesc') },
    { id: 'ultra', label: t(lang, 'qualityUltra'), desc: t(lang, 'qualityUltraDesc') },
  ];

  const zoomOptions: Array<{ id: CameraZoomPreset; label: string }> = [
    { id: 'close', label: t(lang, 'zoomClose') },
    { id: 'normal', label: t(lang, 'zoomNormal') },
    { id: 'wide', label: t(lang, 'zoomWide') },
  ];

  const languageOptions: Array<{ id: LanguageCode; label: string; native: string }> = [
    { id: 'ro', label: 'Română', native: 'RO · Interfață completă în limba română' },
    { id: 'en', label: 'English', native: 'EN · Complete English interface' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/84 overflow-y-auto">
      <div className="w-full max-w-[660px] bg-[#090d16] border border-amber-400/35 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-black text-xl text-white leading-tight">
                {t(lang, 'optionsTitle')}
              </h2>
              <p className="text-xs text-slate-400">
                {t(lang, 'optionsSubtitle')}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto flex flex-col gap-5">
          {/* 0. Language / Limbă */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
              <Globe className="w-4 h-4" /> {t(lang, 'languageSection')}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {languageOptions.map((opt) => {
                const active = lang === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ language: opt.id })}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                      active
                        ? 'bg-amber-500/18 border-amber-400 text-white shadow-inner'
                        : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-extrabold">{opt.label}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{opt.native}</div>
                    </div>
                    {active && (
                      <div className="w-6 h-6 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                        <Check className="w-4 h-4" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 1. Grafică 3D */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-400">
              <Monitor className="w-4 h-4" /> {t(lang, 'graphicsSection')}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {qualityOptions.map((opt) => {
                const active = settings.graphicsQuality === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ graphicsQuality: opt.id })}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      active
                        ? 'bg-amber-500/18 border-amber-400 text-white'
                        : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-extrabold">
                      <span>{opt.label}</span>
                      {active && <Check className="w-3.5 h-3.5 text-amber-400" />}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <ToggleRow
                label={t(lang, 'screenShakeLabel')}
                hint={t(lang, 'screenShakeHint')}
                checked={settings.screenShake}
                onToggle={() => onUpdateSettings({ screenShake: !settings.screenShake })}
              />
              <ToggleRow
                label={t(lang, 'damageNumbersLabel')}
                hint={t(lang, 'damageNumbersHint')}
                checked={settings.showDamageNumbers}
                onToggle={() =>
                  onUpdateSettings({ showDamageNumbers: !settings.showDamageNumbers })
                }
              />
            </div>
          </section>

          {/* 2. Audio & Haptics */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-sky-400">
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}{' '}
              {t(lang, 'audioSection')}
            </div>
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`px-3 py-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-2 shrink-0 cursor-pointer transition ${
                    muted
                      ? 'bg-rose-950/80 border-rose-500/60 text-rose-200'
                      : 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200'
                  }`}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  {muted ? t(lang, 'soundOff') : t(lang, 'soundOn')}
                </button>

                <div className="flex-1 flex items-center gap-3">
                  <span className="text-xs font-semibold text-slate-300 shrink-0 w-24">
                    {t(lang, 'sfxVolume')}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(settings.sfxVolume)}
                    onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) })}
                    className="flex-1 accent-amber-500 cursor-pointer"
                  />
                  <span className="text-xs font-extrabold text-amber-300 tabular-nums w-10 text-right">
                    {Math.round(settings.sfxVolume)}%
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2 border-t border-slate-800/80">
                <span className="text-xs font-semibold text-slate-300 shrink-0 w-28">
                  {t(lang, 'musicVolume')}
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(settings.musicVolume)}
                  onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) })}
                  className="flex-1 accent-sky-400 cursor-pointer"
                />
                <span className="text-xs font-extrabold text-sky-300 tabular-nums w-10 text-right">
                  {Math.round(settings.musicVolume)}%
                </span>
              </div>
            </div>

            <ToggleRow
              label={t(lang, 'hapticsLabel')}
              hint={t(lang, 'hapticsHint')}
              checked={settings.hapticsEnabled}
              onToggle={() => onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
            />
          </section>

          {/* 3. Cameră & Interfață */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
              <Camera className="w-4 h-4" /> {t(lang, 'cameraSection')}
            </div>
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3 flex-wrap">
              <div>
                <div className="text-xs font-bold text-slate-100">
                  {t(lang, 'cameraZoomLabel')}
                </div>
                <div className="text-[11px] text-slate-400">
                  {t(lang, 'cameraZoomHint')}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {zoomOptions.map((z) => {
                  const active = settings.cameraZoom === z.id;
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => onUpdateSettings({ cameraZoom: z.id })}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition cursor-pointer ${
                        active
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {z.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <ToggleRow
                label={t(lang, 'radarLabel')}
                hint={t(lang, 'radarHint')}
                checked={settings.showRadar}
                onToggle={() => onUpdateSettings({ showRadar: !settings.showRadar })}
              />
              <ToggleRow
                label={t(lang, 'rangeRingLabel')}
                hint={t(lang, 'rangeRingHint')}
                checked={settings.showRangeRing}
                onToggle={() => onUpdateSettings({ showRangeRing: !settings.showRangeRing })}
              />
            </div>
          </section>

          {/* 4. Ghid Rapid Controale PC */}
          <section className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-violet-400">
              <Gamepad2 className="w-4 h-4" /> {t(lang, 'controlsSection')}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
              <div className="bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-2">
                <span className="font-extrabold text-amber-300 block">{t(lang, 'ctrlMoveKey')}</span>
                <span className="text-slate-400">{t(lang, 'ctrlMoveDesc')}</span>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-2">
                <span className="font-extrabold text-sky-300 block">{t(lang, 'ctrlDashKey')}</span>
                <span className="text-slate-400">{t(lang, 'ctrlDashDesc')}</span>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-2">
                <span className="font-extrabold text-violet-300 block">{t(lang, 'ctrlSkillKey')}</span>
                <span className="text-slate-400">{t(lang, 'ctrlSkillDesc')}</span>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-2">
                <span className="font-extrabold text-amber-400 block">{t(lang, 'ctrlUltKey')}</span>
                <span className="text-slate-400">{t(lang, 'ctrlUltDesc')}</span>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-2">
                <span className="font-extrabold text-emerald-300 block">{t(lang, 'ctrlFocusKey')}</span>
                <span className="text-slate-400">{t(lang, 'ctrlFocusDesc')}</span>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-2">
                <span className="font-extrabold text-slate-200 block">{t(lang, 'ctrlPauseKey')}</span>
                <span className="text-slate-400">{t(lang, 'ctrlPauseDesc')}</span>
              </div>
            </div>
          </section>

          {/* 5. Resetare Setări / Progres */}
          <section className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  graphicsQuality: DEFAULT_SETTINGS.graphicsQuality,
                  sfxVolume: DEFAULT_SETTINGS.sfxVolume,
                  musicVolume: DEFAULT_SETTINGS.musicVolume,
                  hapticsEnabled: DEFAULT_SETTINGS.hapticsEnabled,
                  cameraZoom: DEFAULT_SETTINGS.cameraZoom,
                  screenShake: DEFAULT_SETTINGS.screenShake,
                  showDamageNumbers: DEFAULT_SETTINGS.showDamageNumbers,
                  showRadar: DEFAULT_SETTINGS.showRadar,
                  showRangeRing: DEFAULT_SETTINGS.showRangeRing,
                })
              }
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 flex items-center gap-1.5 cursor-pointer transition"
            >
              <RotateCcw className="w-3.5 h-3.5" /> {t(lang, 'resetSettings')}
            </button>

            {!inMatch && onResetProgress && (
              <div className="flex items-center gap-2">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="px-3 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-xs font-bold text-rose-300 flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> {t(lang, 'deleteProgress')}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      {t(lang, 'cancel')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmReset(false);
                        onResetProgress();
                      }}
                      className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-extrabold text-white cursor-pointer"
                    >
                      {t(lang, 'confirmDelete')}
                    </button>
                  </>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/70 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-black text-sm cursor-pointer transition"
          >
            {t(lang, 'saveAndClose')}
          </button>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function InstallAppCard() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  return (
    <section className="rounded-xl border border-slate-800 bg-[#111827] p-5 sm:p-6">
      <div className="flex flex-col gap-4 border-b border-slate-800 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Install on Android / Build APK</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            This app is configured as an offline-ready Progressive Web App with Capacitor support
            for generating an Android APK.
          </p>
        </div>

        <div className="shrink-0">
          {isInstalled ? (
            <span className="text-xs font-medium text-emerald-400">Installed as App</span>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={install}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-300"
            >
              <Smartphone className="h-3.5 w-3.5" />
              Install App
            </button>
          ) : isIOS ? (
            <button
              type="button"
              onClick={() => setShowIOSGuide((prev) => !prev)}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg border border-slate-700 bg-[#0d1424] px-4 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-800"
            >
              <Smartphone className="h-3.5 w-3.5 text-slate-400" />
              iOS Install Steps
            </button>
          ) : null}
        </div>
      </div>

      {showIOSGuide && isIOS && (
        <div className="mt-4 rounded-lg border border-slate-700/80 bg-[#0d1424] p-4 text-xs leading-relaxed text-slate-300">
          1. Tap the <strong>Share</strong> button in Safari.
          <br />
          2. Scroll down and tap <strong>Add to Home Screen</strong>.
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-slate-800 bg-[#0d1424] p-4">
          <h3 className="text-sm font-semibold text-slate-100">Option 1: Quick APK (No Android Studio)</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Publish this app so it has a live HTTPS link, then paste that link into{' '}
            <span className="font-mono text-slate-200">pwabuilder.com</span> and download the
            signed Android APK package directly.
          </p>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0d1424] p-4">
          <h3 className="text-sm font-semibold text-slate-100">Option 2: GitHub Actions / Capacitor APK</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Sync this project to GitHub. The included workflow builds{' '}
            <span className="font-mono text-slate-200">app-debug.apk</span> automatically under
            the <strong>Actions</strong> tab, or run{' '}
            <span className="font-mono text-slate-200">npx cap add android</span> locally.
          </p>
        </div>
      </div>
    </section>
  );
}

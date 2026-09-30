export interface DesignSystemLoaderOptions {
  cdnHref: string;
  localHref: string;
  integrity?: string;
  timeoutMs?: number;
}

export interface DesignSystemLoadResult {
  source: 'cdn' | 'local';
  reason?: 'cdn_error' | 'timeout';
}

function loadStylesheet(
  href: string,
  options: {
    id: string;
    integrity?: string;
    crossOrigin?: string;
    timeoutMs?: number;
  },
): Promise<void> {
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.id = options.id;
    link.rel = 'stylesheet';
    link.href = href;

    if (options.integrity) link.integrity = options.integrity;
    if (options.crossOrigin) link.crossOrigin = options.crossOrigin;

    const timer = window.setTimeout(
      () => {
        link.remove();
        reject(new Error('stylesheet_timeout'));
      },
      options.timeoutMs ?? 2000,
    );

    link.onload = () => {
      window.clearTimeout(timer);
      resolve();
    };

    link.onerror = () => {
      window.clearTimeout(timer);
      link.remove();
      reject(new Error('stylesheet_error'));
    };

    document.head.appendChild(link);
  });
}

export async function loadDesignSystem(
  options: DesignSystemLoaderOptions,
): Promise<DesignSystemLoadResult> {
  try {
    await loadStylesheet(options.cdnHref, {
      id: 'gamb-design-system-cdn',
      integrity: options.integrity,
      crossOrigin: 'anonymous',
      timeoutMs: options.timeoutMs,
    });

    return { source: 'cdn' };
  } catch (error) {
    await loadStylesheet(options.localHref, {
      id: 'gamb-design-system-local',
      timeoutMs: options.timeoutMs,
    });

    return {
      source: 'local',
      reason:
        error instanceof Error &&
        error.message === 'stylesheet_timeout'
          ? 'timeout'
          : 'cdn_error',
    };
  }
}

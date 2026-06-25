let promise: Promise<any> | null = null;

export function loadYmaps(): Promise<any> {
  if (promise) return promise;

  promise = new Promise((resolve, reject) => {
    const key = import.meta.env.VITE_YANDEX_MAPS_API_KEY;
    if (!key) {
      reject(new Error('Не задан ключ Яндекс.Карт'));
      return;
    }

    const existing = (window as any).ymaps;
    if (existing && existing.Map) {
      existing.ready(() => resolve(existing));
      return;
    }

    const script = document.createElement('script');
    script.src = `https://api-maps.yandex.ru/2.1/?apikey=${key}&lang=ru_RU`;
    script.onload = () =>
      (window as any).ymaps.ready(() => resolve((window as any).ymaps));
    script.onerror = () => reject(new Error('Не удалось загрузить Яндекс.Карты'));
    document.head.appendChild(script);
  });

  return promise;
}

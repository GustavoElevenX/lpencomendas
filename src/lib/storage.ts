function adapter(kind: 'localStorage' | 'sessionStorage') {
  return {
    getItem(key: string) {
      try {
        return window[kind].getItem(key);
      } catch {
        return null;
      }
    },
    setItem(key: string, value: string) {
      try {
        window[kind].setItem(key, value);
      } catch {}
    },
    removeItem(key: string) {
      try {
        window[kind].removeItem(key);
      } catch {}
    },
  };
}
export const local = adapter('localStorage');
export const session = adapter('sessionStorage');

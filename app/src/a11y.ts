import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** VoiceOver ignores live regions, so iPhone needs the words spoken explicitly. */
export function useAnnounce(message: string, delayMs = 500) {
  useEffect(() => {
    if (Platform.OS !== 'ios' || !message) return;
    // A short wait lets a screen change finish, which would otherwise cut the words off.
    const id = setTimeout(() => AccessibilityInfo.announceForAccessibility(message), delayMs);
    return () => clearTimeout(id);
  }, [message, delayMs]);
}

/** True while VoiceOver or TalkBack is on. */
export function useScreenReader() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then(setOn, () => {});
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => sub.remove();
  }, []);
  return on;
}

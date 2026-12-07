import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';

type MessageTree = Record<string, unknown>;

function deepMergeWithArabicFallback(fallback: MessageTree, target: MessageTree): MessageTree {
  const result: MessageTree = { ...fallback };
  for (const [key, value] of Object.entries(target)) {
    if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      fallback[key] &&
      typeof fallback[key] === 'object' &&
      !Array.isArray(fallback[key])
    ) {
      result[key] = deepMergeWithArabicFallback(
        fallback[key] as MessageTree,
        value as MessageTree
      );
    } else if (value !== undefined) {
      result[key] = value;
    }
  }
  return result;
}

export default getRequestConfig(async ({ requestLocale }) => {
  // This typically corresponds to the `[locale]` segment
  let locale = await requestLocale;

  // Ensure that the incoming locale is valid
  if (!locale || !routing.locales.includes(locale as (typeof routing.locales)[number])) {
    locale = routing.defaultLocale;
  }

  const arMessages = (await import('../../messages/ar.json')).default as MessageTree;
  if (locale === 'ar') {
    return { locale, messages: arMessages };
  }

  const localeMessages = (await import(`../../messages/${locale}.json`)).default as MessageTree;
  return {
    locale,
    messages: deepMergeWithArabicFallback(arMessages, localeMessages),
  };
});

/** Vite plugin: the dev server serves `index.html` without the GoatCounter script. It counts nothing on localhost or
 *  the LAN anyway, but warns about every hit it skips, which buries real problems in `?check`. Without the script
 *  `countPlay` (`core/analytics.ts`) does nothing. The build keeps the tag. */
export const noPlayCounter = {
  name: 'no-play-counter',
  apply: 'serve' as const,
  transformIndexHtml: (html: string): string => html.replace(/<script data-goatcounter=[^>]*><\/script>/, ''),
};

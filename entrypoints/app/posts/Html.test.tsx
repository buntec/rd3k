// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { InlineMedia } from '@/utils/reddit';
import { Html } from './Html';

function render(html: string, media?: InlineMedia) {
  const markup = renderToStaticMarkup(<Html html={html} media={media} />);
  return new DOMParser().parseFromString(markup, 'text/html').body;
}

describe('post HTML', () => {
  it('keeps Markdown formatting and strips unsafe markup and form controls', () => {
    const body = render(`
      <p onclick="alert(1)"><strong>Hello</strong> <a href="javascript:alert(1)">link</a></p>
      <script>alert(1)</script><style>p { display: none }</style>
      <form><input><button>Submit</button></form>
    `);
    expect(body.querySelector('p > strong')?.textContent).toBe('Hello');
    expect(body.querySelector('a')?.textContent).toBe('link');
    expect(body.querySelector('script, style, form, input, button, [onclick], [href]')).toBeNull();
  });

  it('routes subreddit links in the app and opens external links in a separate tab', () => {
    const body = render('<a href="/r/cats" target="_blank">Cats</a><a href="https://example.com">Site</a>');
    const [internal, external] = body.querySelectorAll('a');
    expect(internal?.getAttribute('href')).toBe('#/r/cats');
    expect(internal?.hasAttribute('target')).toBe(false);
    expect(external).toMatchObject({
      href: 'https://example.com/',
      target: '_blank',
      rel: 'noopener noreferrer',
    });
  });

  it('shows inline media inside the sanitized link', () => {
    const url = 'https://i.redd.it/cat.jpg';
    const body = render(`<a href="${url}">photo</a>`, {
      cat: { image: { url, width: 640, height: 480 } },
    });
    expect(body.querySelector('a.md-image > img')).toMatchObject({ src: url, width: 640, height: 480 });
  });
});

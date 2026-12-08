import { useMemo } from 'react';

const HAS_TAG = /<\/?[a-z][\s\S]*>/i;
const ALLOWED_TAGS = new Set(['STRONG', 'B', 'EM', 'I', 'U', 'BR', 'SPAN', 'P', 'A']);

function decodeEntities(value) {
  if (!value || typeof value !== 'string') return '';
  // Handle common double-encoding from CMS textareas (&lt;strong&gt;…)
  let out = value
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/gi, '&');
  return out;
}

function sanitizeNode(node) {
  const children = Array.from(node.childNodes);
  children.forEach((child) => {
    if (child.nodeType === Node.ELEMENT_NODE) {
      if (!ALLOWED_TAGS.has(child.tagName)) {
        const parent = child.parentNode;
        while (child.firstChild) parent.insertBefore(child.firstChild, child);
        parent.removeChild(child);
        return;
      }

      Array.from(child.attributes).forEach((attr) => {
        const name = attr.name.toLowerCase();
        if (child.tagName === 'A' && name === 'href') {
          const href = String(attr.value || '').trim();
          const safe =
            /^(https?:|mailto:|tel:|\/|#)/i.test(href) &&
            !/^\s*javascript:/i.test(href);
          if (!safe) child.removeAttribute(attr.name);
          else {
            child.setAttribute('rel', 'noopener noreferrer');
            if (/^https?:/i.test(href)) child.setAttribute('target', '_blank');
          }
          return;
        }
        child.removeAttribute(attr.name);
      });

      sanitizeNode(child);
    } else if (child.nodeType !== Node.TEXT_NODE) {
      child.parentNode?.removeChild(child);
    }
  });
}

/** Allow limited inline HTML from admin CMS fields (strong/em/br/links). */
export function sanitizeCmsHtml(raw) {
  if (raw == null) return '';
  const decoded = decodeEntities(String(raw));
  if (!decoded.trim()) return '';
  if (typeof document === 'undefined') {
    return decoded.replace(/<(?!\/?(?:strong|b|em|i|u|br|span|p|a)\b)[^>]*>/gi, '');
  }

  const wrap = document.createElement('div');
  wrap.innerHTML = decoded;
  sanitizeNode(wrap);
  return wrap.innerHTML;
}

export function hasCmsHtml(value) {
  return typeof value === 'string' && HAS_TAG.test(decodeEntities(value));
}

/**
 * Renders CMS text. Plain strings stay escaped; markup like <strong> is sanitized + rendered.
 * @param {object} props
 * @param {string} [props.as='span'] wrapper tag when HTML is present
 * @param {string} props.html content from admin
 * @param {string} [props.className]
 */
export default function CmsHtml({ as = 'span', html, className, ...rest }) {
  const Tag = as;
  const value = html == null ? '' : String(html);
  const safe = useMemo(() => sanitizeCmsHtml(value), [value]);
  const isMarkup = useMemo(() => hasCmsHtml(value), [value]);

  if (!value) return null;

  if (!isMarkup) {
    return (
      <Tag className={className} {...rest}>
        {value}
      </Tag>
    );
  }

  return (
    <Tag
      className={className}
      {...rest}
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  );
}

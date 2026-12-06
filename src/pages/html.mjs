export const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

export function copyText(copy, language) {
  return copy[language] ?? copy.la;
}

export function paragraph(copy, language, className = '') {
  const latin = copy[language] == null ? ' lang="la"' : '';
  const classAttribute = className ? ` class="${className}"` : '';
  return [].concat(copyText(copy, language)).flatMap((text) => text.split(/\r?\n/)).map((text) => (
    `<p${latin}${classAttribute}>${escape(text)}</p>`
  )).join('\n');
}

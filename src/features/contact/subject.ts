export function contactSubject(input: string, message: string): string {
  const subject = input.replace(/[\x00-\x1f\x7f]+/g, ' ').trim();
  if (subject) return subject;
  const text = message.toLowerCase();
  if (/\b(prácticas|empleo|puesto|entrevista|oferta)\b/u.test(text)) return 'Portfolio · Oportunidad profesional';
  if (/\b(job|internship|hiring|role|interview)\b/.test(text)) return 'Portfolio · Job opportunity';
  if (/\b(proyecto|colaboración|colaborar)\b/u.test(text)) return 'Portfolio · Proyecto';
  if (/\b(project|collaboration|collaborate)\b/.test(text)) return 'Portfolio · Project';
  return 'Portfolio · Contact';
}

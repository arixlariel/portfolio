const topics = [
  [/wall-runner/i, 'Arcade 3D', '3D arcade game'],
  [/online portfolio|portafolio online/i, 'Salido de un meteorito!', 'Straight out of a meteor!'],
  [/banderas|world flags/i, 'Quiz de banderas', 'World flags quiz'],
  [/CTFd/i, 'Tema para CTFd', 'CTFd theme'],
  [/open badges/i, 'Insignias digitales', 'Digital badges'],
  [/main website|web principal/i, 'Web de la comunidad', 'Community website'],
  [/app for schools|centros educativos/i, 'Plataforma educativa', 'Learning platform'],
  [/static analysis|análisis estático/i, 'Tutor de análisis estático', 'Static analysis tutor'],
  [/voleibol|volleyball/i, 'Rotaciones de voleibol', 'Volleyball rotations'],
] as const;

export function projectSummary(description: string, lang: 'es' | 'en' = 'en'): string {
  const lead = description.replace(/\.{2,}|…/gu, ' ').replace(/^[\w-]+\s+—\s+/u, '').split(/[!:;]|\.\s|,\s|\s\(/u)[0].trim();
  const topic = topics.find(([pattern]) => pattern.test(lead));
  if (topic) return topic[lang === 'es' ? 1 : 2];
  const phrase = lead.split(/\s+(?:for|with|and|para|con|y)\s+/iu)[0];
  return phrase.length <= 20 ? phrase : lang === 'es' ? 'Proyecto de software' : 'Software project';
}

export function projectDescription(text: string): string {
  const body = text.trim().replace(/[.!?…]+$/u, '').trimEnd();
  return body ? body + '.' : '';
}

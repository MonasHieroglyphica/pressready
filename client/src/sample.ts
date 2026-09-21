import { api, send } from './api';
import type { Project } from './domain/types';

export async function createSample(): Promise<Project> {
  const book = await api<Project>('/books', send({ title: 'The Quiet City' }));
  const form = new FormData();
  const sampleText = 'THE QUIET CITY\n\nBy Eleanor Vale\n\nCHAPTER 1\n\nA city is remembered not only for its buildings, but for the spaces between them. Squares, gardens and covered walks give ordinary life a shared setting.\n\nCHAPTER 2\n\nThe streets changed as the town grew. Workshops gave way to shops, and footpaths gradually connected the centre with the surrounding neighbourhoods.';
  form.append('files', new File([sampleText], 'the-quiet-city.txt', { type: 'text/plain' }));
  const image = await fetch('/sample-reading-room.png');
  if (image.ok && image.headers.get('content-type')?.startsWith('image/')) form.append('files', new File([await image.blob()], 'reading-room.png', { type: 'image/png' }));
  form.append('revision', String(book.revision));
  const imported = await api<Project>(`/books/${book.id}/import`, { method: 'POST', body: form });
  const imageSection = imported.sections.find(s => s.html.includes('<img'));
  const textSections = imported.sections.filter(s => !s.html.includes('<img'));
  const imageHtml = imageSection?.html || '';
  const imageDoc = new DOMParser().parseFromString(imageHtml, 'text/html');
  const img = imageDoc.querySelector('img');
  if (img) {
    img.setAttribute('alt', 'A fictional historic public reading room overlooking a town square.');
    img.setAttribute('data-credit', 'AI-generated sample artwork created for PressReady.');
  }
  const photo = img ? `<figure>${img.outerHTML}<figcaption>The reading room overlooking the square, c. 1920.</figcaption></figure>` : '';
  const chapter = (title: string, html: string, kind: Project['sections'][number]['kind'] = 'chapter') => ({ id: crypto.randomUUID(), title, kind, html });
  const next: Project = { ...imported, title: 'The Quiet City', author: 'Eleanor Vale', sections: [
    chapter('Title page', '<p>The Quiet City</p><p>Eleanor Vale</p>', 'front'),
    chapter('Copyright', '<p>Fictional sample manuscript created for testing PressReady.</p><p>The architectural illustration is AI-generated sample artwork, not an archival photograph.</p>', 'front'),
    chapter('Introduction', '<p>This sample explores the shared places that give a city its character. Its text and illustration are fictional and intended for testing.</p>', 'front'),
    chapter('Streets and stories', '<p>Every street contains evidence of earlier lives. Doorways, shopfronts and public buildings record changes that are easy to overlook in the course of an ordinary day.</p>'),
    chapter('The growing city', '<p>The streets changed as the town grew. Workshops gave way to shops, and footpaths gradually connected the centre with the surrounding neighbourhoods.</p>'),
    chapter('Public spaces', '<p>A city is remembered not only for its buildings, but for the spaces between them. Squares, gardens and covered walks give ordinary life a shared setting.</p><p>The old reading room stood at the edge of the square. Its wide entrance and generous windows offered a quiet invitation to anyone passing through.</p>' + photo + '<p>Inside, long tables, tall windows and rows of books created a calm space where people could read, think and meet. It was a place for everyone, and it helped make the city feel more like a home.</p>'),
    chapter('Buildings for everyone', '<p>Public buildings were built for varied purposes. A library needed light, a market needed shelter, and a meeting hall needed room for people to gather.</p>'),
    chapter('A changing skyline', '<p>New buildings altered the skyline without erasing every trace of the past. Looking closely reveals old materials beside new additions.</p>'),
    chapter('Acknowledgements', '<p>Thank you to everyone testing PressReady.</p>', 'back'),
    chapter('About the author', '<p>Eleanor Vale is a fictional author used in this sample book.</p>', 'back'),
  ], answers: {}, messages: [{ role: 'assistant', text: 'Your sample book is ready to explore. It contains fictional text and an AI-generated illustration. Select a question or edit the draft directly.' }] };
  for (const [index, original] of textSections.entries()) {
    const target = next.sections[index];
    if (target) { target.id = original.id; target.sourceId = original.sourceId; }
  }
  const illustrated = next.sections.find(s => s.title === 'Public spaces');
  if (illustrated && imageSection) { illustrated.id = imageSection.id; illustrated.sourceId = imageSection.sourceId; }
  return api<Project>(`/books/${book.id}`, { method: 'PUT', body: JSON.stringify(next) });
}

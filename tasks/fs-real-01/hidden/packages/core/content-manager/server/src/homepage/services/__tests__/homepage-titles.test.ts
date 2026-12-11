// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { createHomepageService } from '../homepage';

jest.mock('@strapi/utils', () => ({
  ...jest.requireActual('@strapi/utils'),
  contentTypes: {
    ...jest.requireActual('@strapi/utils').contentTypes,
    hasDraftAndPublish: jest.fn(() => false),
  },
}));

const article = {
  uid: 'api::article.article',
  info: { displayName: 'Article' },
  kind: 'collectionType',
  options: {},
  attributes: { title: { type: 'string' } },
};

const serviceFor = (documents: Record<string, unknown>[], canReadTitle: boolean) => {
  const contentTypes = { 'api::article.article': article };
  const strapi = {
    admin: {
      services: {
        permission: {
          findMany: jest.fn(async () => [{ subject: 'api::article.article' }]),
        },
      },
    },
    log: { warn: jest.fn() },
    contentTypes,
    requestContext: {
      get: jest.fn(() => ({ state: { user: { id: 1 }, userAbility: {} } })),
    },
    db: {
      query: jest.fn(() => ({
        findMany: jest.fn(async () => [
          {
            value: JSON.stringify({
              uid: 'api::article.article',
              settings: { mainField: 'title' },
            }),
          },
        ]),
      })),
    },
    plugin: jest.fn(() => ({
      service: jest.fn(() => ({
        create: jest.fn(() => ({
          cannot: { read: jest.fn((_entity: null, field: string) => field === 'title' && !canReadTitle) },
          sanitizedQuery: { read: jest.fn(async (query: unknown) => query) },
        })),
      })),
    })),
    contentType: jest.fn((uid: keyof typeof contentTypes) => contentTypes[uid]),
    documents: jest.fn(() => ({ findMany: jest.fn(async () => documents) })),
  };

  return createHomepageService({ strapi } as any);
};

describe('recent documents titles', () => {
  it('returns an empty title for an entry whose main field is empty, never its document id', async () => {
    const service = serviceFor(
      [
        { documentId: 'doc-empty', title: '', updatedAt: '2026-01-04T00:00:00.000Z' },
        { documentId: 'doc-null', title: null, updatedAt: '2026-01-03T00:00:00.000Z' },
        { documentId: 'doc-missing', updatedAt: '2026-01-02T00:00:00.000Z' },
        { documentId: 'doc-titled', title: 'Hello', updatedAt: '2026-01-01T00:00:00.000Z' },
      ],
      true
    );

    const result = await service.queryLastDocuments({ sort: 'updatedAt:desc' });

    expect(result.map((document: { documentId: string; title: string }) => [document.documentId, document.title])).toEqual([
      ['doc-empty', ''],
      ['doc-null', ''],
      ['doc-missing', ''],
      ['doc-titled', 'Hello'],
    ]);
  });

  it('still returns the document id for a role that cannot read the main field', async () => {
    const service = serviceFor([{ documentId: 'doc-hidden', updatedAt: '2026-01-01T00:00:00.000Z' }], false);

    const result = await service.queryLastDocuments({ sort: 'updatedAt:desc' });

    expect(result).toMatchObject([{ documentId: 'doc-hidden', title: 'doc-hidden' }]);
  });
});

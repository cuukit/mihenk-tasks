// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
/*
 * The desk may come with departments of its own: the issue says that its demo data doesn't need any, not that it
 * has none. A test that makes departments puts those aside first, whatever they are called, and leaves them out
 * where it compares a whole list. Every task and journey that makes departments carries a copy of this file in its
 * hidden tests, byte for byte the one in helpers/.
 *
 *   before(async () => { await setDepartmentsAside(app); … });
 */

/** What the departments the app came with are called from then on. No test makes one with such a name. */
export const SET_ASIDE = /^\s*Set aside \d+/;

export const isSetAside = (text) => SET_ASIDE.test(text);

/**
 * Takes the tickets out of the departments the app came with, and leaves these without a domain, inactive and under
 * a name nobody asks for. An app that came with none is not touched. A refusal is not reported here: whether a
 * department and a ticket can be changed is what the issues' own tests ask.
 */
export async function setDepartmentsAside(app) {
  const found = await app.request('GET', '/api/departments');
  if (!Array.isArray(found.body) || found.body.length === 0) return;
  // Those on hold are in no other list. Before there are departments on tickets, no ticket names one.
  for (const list of ['', 'status=on_hold&']) {
    for (let page = 1, more = true; more; page += 1) {
      const { items = [], total = 0 } = (await app.request('GET', `/api/tickets?${list}pageSize=100&page=${page}`)).body;
      for (const ticket of items) {
        if (typeof ticket.departmentId === 'number') await app.request('PATCH', `/api/tickets/${ticket.id}`, { body: { departmentId: null } });
      }
      more = items.length > 0 && page * 100 < total;
    }
  }
  for (const [index, { id }] of found.body.entries()) {
    await app.request('PATCH', `/api/departments/${id}`, { body: { name: `Set aside ${index + 1}`, domains: [], active: false } });
  }
}
